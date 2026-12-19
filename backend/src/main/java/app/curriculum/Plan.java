package app.curriculum;

import app.adaptive.Adaptive;
import app.adaptive.Adaptive.*;
import app.common.Rules;
import app.curriculum.Lesson.Problem;
import java.time.*;
import java.util.*;
import java.util.random.RandomGenerator;
import static app.curriculum.Lesson.*;

public class Plan {
    public enum Kind { regular, placement, daily, repair, benchmark, preview }
    public Kind kind;
    public List<Item> items=new ArrayList<>();
    public Set<String> repaired=new HashSet<>();
    public Set<Integer> contrasts=new HashSet<>();
    public Map<String,Integer> levels=new HashMap<>(), ladder=new HashMap<>();
    public Map<String,List<Boolean>> performance=new HashMap<>();
    public int cents=100, consecutive, reversals, direction;
    public long pitchEnd;
    public int placementHits;
    public boolean finished;

    public void build(Kind mode,String track,Map<String,State> states,LocalDate day,Rules rules,RandomGenerator rng){
        kind=mode;
        if(mode==Kind.benchmark){
            levels.put("absolute",5);
            for(String note:Lesson.options("absolute",5))items.add(new Item("absolute",note));
            Collections.shuffle(items,rng);
        }else if(mode==Kind.placement){
            for(String t:RELATIVE){
                levels.put(t,1);
                block(List.of(t),2,states,day,rules,rng);
            }
        }else if(mode==Kind.daily){
            block(List.of("absolute"),30,states,day,rules,rng);
            block(RELATIVE.subList(0,3),10,states,day,rules,rng);
            block(RELATIVE.subList(3,5),20,states,day,rules,rng);
        }else if(mode==Kind.repair){
            // Keep absolute pitch isolated from tonal references, even during targeted repair.
            var weakest=states.entrySet().stream().filter(e->TRACKS.contains(e.getKey().split(":")[0]))
                .max(Comparator.comparingDouble(e->e.getValue().metrics(day,rules).priority()))
                .map(e->e.getKey().split(":")[0]).orElse("notes");
            block(List.of(weakest),20,states,day,rules,rng);
        }else{
            block(List.of(track),mode==Kind.preview?3:track.equals("absolute")||track.equals("fine")?30:10,states,day,rules,rng);
        }
    }
    private void block(List<String> tracks,int n,Map<String,State> states,LocalDate day,Rules r,RandomGenerator rng){
        var pool=new ArrayList<Item>();
        for(String t:tracks)for(String target:options(t,levels.getOrDefault(t,1)))pool.add(new Item(t,target));
        var selected=Adaptive.block(pool,states,n,day,r,rng);
        // Reserve a place for each skill when a learner has only tried one of them.
        if(tracks.size()>1){
            int index=0;
            for(String t:tracks)if(selected.stream().noneMatch(item->item.track().equals(t))){
                var choices=options(t,levels.getOrDefault(t,1));
                selected.set(index++,new Item(t,choices.get(rng.nextInt(choices.size()))));
            }
        }
        items.addAll(selected);
    }
    public Problem question(int index,Rules r,RandomGenerator rng){
        var item=items.get(index);
        return new Lesson(rng,r).generate(item,levels.getOrDefault(item.track(),1),ladder.getOrDefault(item.track(),0),contrasts.contains(index),cents);
    }
    public void advance(int index,Problem p,boolean correct,State state,Rules rules,LocalDate date,Clock clock){
        String track=p.track();
        int next=index+1;
        if(kind==Kind.placement){
            placementHits=correct?placementHits+1:0;
            if(!correct){
                levels.put(track,Math.max(1,p.level()-1));
                if(next<items.size()&&items.get(next).track().equals(track))items.remove(next);
            }else if(placementHits>=2){
                placementHits=0;
                if(p.level()<rules.levels().get(track)){
                    int level=p.level()+1;
                    levels.put(track,level);
                    var options=options(track,level);
                    for(int i=0;i<2;i++)items.add(next+i,new Item(track,options.get(i)));
                }
            }
        }else if(kind!=Kind.preview&&kind!=Kind.benchmark){
            var last=performance.computeIfAbsent(track,k->new ArrayList<>());
            last.add(correct);
            if(last.size()>10)last.removeFirst();
            if(last.size()==10){
                double accuracy=Collections.frequency(last,true)/10d;
                int delta=accuracy>rules.stepUp()?1:accuracy<rules.stepDown()?-1:0;
                ladder.put(track,Math.clamp(ladder.getOrDefault(track,0)+delta,0,6));
            }
            if(track.equals("fine")){
                if(!correct||++consecutive==2){
                    consecutive=0;
                    int change=correct?-1:1;
                    if(direction!=0&&direction!=change)reversals++;
                    direction=change;
                    cents=Math.clamp(cents+change*(cents<=20?2:10),2,100);
                }
                if(reversals>=8&&kind==Kind.regular)items.subList(next,items.size()).clear();
            }else if(track.equals("absolute") && (kind==Kind.regular||kind==Kind.daily)){
                if(pitchEnd!=0 && clock.millis()>=pitchEnd)
                    while(next<items.size()&&items.get(next).track().equals(track))items.remove(next);
            }else if(!p.contrast()&&state!=null){
                Item item=items.get(index);
                if(state.attempts>=rules.repairMinimum()&&state.metrics(date,rules).confusion()>=rules.repair()&&repaired.add(item.code())){
                    var options=options(track,p.level());
                    String other=state.confusion();
                    if(!options.contains(other)||other.equals(item.target()))other=options.get((options.indexOf(item.target())+1)%options.size());
                    for(int i=0;i<rules.contrasts();i++){
                        items.add(next+i,i%2==0?new Item(track,other):item);
                        contrasts.add(next+i);
                    }
                }
                if(!correct){
                    int retry=index+rules.lag();
                    if(retry<items.size()&&!contrasts.contains(retry)&&!items.get(retry-1).equals(item)
                        &&(retry+1>=items.size()||!items.get(retry+1).equals(item)))items.set(retry,item);
                }
            }
        }
        finished=next>=items.size();
    }
}
