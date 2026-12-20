package app.adaptive;

import app.common.Rules;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.random.RandomGenerator;

public final class Adaptive {
    private Adaptive() {}
    public record Day(LocalDate date,boolean correct) {}
    public record Metrics(double probability,double mastery,double due,double confusion,double priority,boolean mastered) {}
    public static final class State {
        public double a,b;
        public int attempts,days,today,hits;
        public double halfLife=1;
        public LocalDate last;
        public List<Integer> times=new ArrayList<>();
        public List<String> recent=new ArrayList<>();

        public double effectiveHalfLife(Rules r){
            if(today==0)return halfLife;
            return hits>=today*r.retention()?halfLife*2:Math.max(1,halfLife/2);
        }
        public void update(LocalDate date,boolean correct,String given,int ms,Rules r){
            if(!date.equals(last)){
                halfLife=effectiveHalfLife(r);
                today=hits=0;
                last=date;
                days++;
            }
            attempts++;
            today++;
            a=r.decay()*a+(correct?1:0);
            b=r.decay()*b+(correct?0:1);
            if(correct){hits++;times.add(ms);}
            recent.add(correct?"":given);
            if(recent.size()>r.window())recent.removeFirst();
        }
        public String confusion(){
            var counts=new LinkedHashMap<String,Integer>();
            for(String s:recent)if(!s.isBlank())counts.merge(s,1,Integer::sum);
            return counts.entrySet().stream().max(Map.Entry.comparingByValue()).map(Map.Entry::getKey).orElse("");
        }
        public Metrics metrics(LocalDate date, Rules r){
            double p=(a+1)/(a+b+2), f=0;
            if(!times.isEmpty()){
                var sorted=times.stream().sorted().toList();
                double median=(sorted.get((sorted.size()-1)/2)+sorted.get(sorted.size()/2))/2.0;
                f=Math.clamp((r.slowMs()-median)/(r.slowMs()-r.fastMs()),0,1);
            }
            double m=p*(r.base()+r.speed()*f);
            double due=last==null?0:1-Math.pow(2,-Math.max(0,ChronoUnit.DAYS.between(last,date))/effectiveHalfLife(r));
            String wrong=confusion();
            double c=wrong.isEmpty()?0:(double)Collections.frequency(recent,wrong)/recent.size();
            double rank=r.weakness()*(1-m)+r.dueWeight()*due+r.confusionWeight()*c+r.novelty()/Math.sqrt(1+attempts);
            return new Metrics(p,m,due,c,rank,m>=r.mastery()&&attempts>=r.masteryCount()&&days>=r.masteryDays());
        }
    }
    public record Gate(int answers,int hits,int days) {
        public boolean met(List<Day> history){
            if(history.size()<answers)return false;
            var tail=history.subList(history.size()-answers,history.size());
            return tail.stream().filter(Day::correct).count()>=hits
                && tail.stream().map(Day::date).distinct().count()>=days;
        }
    }
    public static Gate gate(int level,Rules r){
        return switch(level){
            case 1 -> new Gate(10,6,1);
            case 2 -> new Gate(10,7,1);
            case 3 -> new Gate(10,8,1);
            case 4 -> new Gate(15,12,1);
            case 5 -> new Gate(20,16,2);
            case 6 -> new Gate(20,17,2);
            case 7 -> new Gate(25,21,2);
            case 8 -> new Gate(30,25,2);
            case 9 -> new Gate(30,26,3);
            case 10 -> new Gate(35,30,3);
            default -> new Gate(r.gateAnswers(),(int)Math.ceil(r.gateAnswers()*r.gateAccuracy()),r.gateDays());
        };
    }
    public static boolean promotes(List<Day> history, Rules r){
        return gate(11,r).met(history);
    }

    public record Item(String track,String target) {
        public String code(){return track+":"+target;}
    }
    public static List<Item> block(List<Item> pool, Map<String,State> states, int size, LocalDate day, Rules r, RandomGenerator rng){
        Map<Item,Metrics> metrics=new LinkedHashMap<>();
        for(var item:pool)metrics.put(item,states.getOrDefault(item.code(),new State()).metrics(day,r));
        var known=pool.stream().filter(i->states.containsKey(i.code())).toList();
        var fresh=new ArrayList<>(pool.stream().filter(i->!known.contains(i)).toList());
        var active=known.isEmpty()?pool:known;
        var warm=active.stream().sorted(Comparator.comparingDouble(i->-metrics.get(i).mastery())).limit(3).toList();
        var review=active.stream().filter(i->metrics.get(i).mastered()&&metrics.get(i).due()>0)
            .sorted(Comparator.comparingDouble(i->-metrics.get(i).due())).limit(4).toList();
        boolean introduce=active.stream().allMatch(i->metrics.get(i).probability()>=r.introduce());
        var out=new ArrayList<Item>();
        for(int i=0;i<size;i++){
            int slot=i*20/size;
            var group=slot<2?warm:slot>=13&&slot<17&&!review.isEmpty()?review:
                slot>=17&&introduce&&!fresh.isEmpty()?fresh:active;
            Item previous=out.isEmpty()?null:out.getLast();
            if(group.size()==1&&group.contains(previous))group=active.size()>1?active:pool;
            var options=group.stream().filter(item->!item.equals(previous)).toList();
            if(options.isEmpty())options=pool;
            double weight=options.stream().mapToDouble(item->metrics.get(item).priority()).sum();
            double draw=rng.nextDouble()*weight;
            var selected=options.getLast();
            for(var item:options)if((draw-=metrics.get(item).priority())<=0){selected=item;break;}
            out.add(selected);
            fresh.remove(selected);
        }
        return out;
    }
}
