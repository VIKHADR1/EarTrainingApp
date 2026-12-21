package app;

import app.adaptive.Adaptive;
import app.adaptive.Adaptive.*;
import app.common.Rules;
import app.curriculum.Lesson;
import app.curriculum.Plan;
import app.theory.Music;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.context.properties.source.MapConfigurationPropertySource;
import static org.junit.jupiter.api.Assertions.*;
import static app.theory.Music.*;

class DomainTest {
    @Test void variedLessonsEvenWithOnlyTwoFamiliarNotes() throws Exception {
        var r=rules();
        var day=LocalDate.of(2026,1,1);
        var history=Map.of("absolute:C",new State(),"absolute:G",new State());
        for(int level=1;level<=2;level++)for(String track:Lesson.TRACKS)for(int seed=0;seed<50;seed++){
            var rng=new Random(seed);
            var plan=new Plan();
            plan.levels.put(track,level);
            plan.build(Plan.Kind.regular,track,history,day,r,rng);
            var heard=new HashSet<List<List<Double>>>();
            var answers=new ArrayList<String>();
            for(int i=0;i<10;i++){
                var q=plan.question(i,r,rng);
                String context=track+" level "+level+" seed "+seed+" "+answers;
                assertTrue(heard.add(q.tones()),context);
                answers.add(q.target());
                if(q.choices().size()>2&&i>0)assertNotEquals(answers.get(i-1),q.target(),context);
                if(q.choices().size()>2&&i>=5)assertNotEquals(answers.subList(i-5,i-2),answers.subList(i-2,i+1),context);
                if(i>=3)assertFalse(answers.get(i-3).equals(answers.get(i-1))&&answers.get(i-2).equals(q.target()),context);
                plan.advance(i,q,true,null,r,day,Clock.systemUTC());
            }
            assertEquals(Math.min(10,Lesson.options(track,level).size()),new HashSet<>(answers).size());
        }
        assertEquals(4,Lesson.options("absolute",1).size());
        assertEquals(6,Lesson.options("absolute",2).size());
    }
    @Test void previewAndRepairStayMixed() throws Exception {
        var r=rules();
        var day=LocalDate.of(2026,1,1);
        var rng=new Random(2026);
        var patterns=new HashSet<List<Item>>();
        for(int i=0;i<50;i++){
            var preview=new Plan();
            preview.build(Plan.Kind.preview,"absolute",Map.of(),day,r,rng);
            assertEquals(3,new HashSet<>(preview.items).size());
            patterns.add(preview.items);
        }
        assertTrue(patterns.size()>12);
        var plan=new Plan();
        plan.levels.put("notes",2);
        plan.build(Plan.Kind.regular,"notes",Map.of(),day,r,rng);
        var state=new State();
        for(int i=0;i<8;i++)state.update(day,false,"G",2000,r);
        var heard=new HashSet<List<List<Double>>>();
        for(int i=0;i<10;i++){
            var q=plan.question(i,r,rng);
            assertTrue(heard.add(q.tones()));
            plan.advance(i,q,false,state,r,day,Clock.systemUTC());
        }
        assertEquals(5,new HashSet<>(plan.items).size());
        assertTrue(new HashSet<>(plan.items.subList(1,7)).size()>2);
    }
    static Rules rules() throws Exception {
        var p=new Properties();
        try(var in=DomainTest.class.getResourceAsStream("/practice.properties")){p.load(in);}
        return new Binder(new MapConfigurationPropertySource(p)).bind("practice",Rules.class).get();
    }
    @Test void spelling(){
        String[] major={"C D E F G A B","D♭ E♭ F G♭ A♭ B♭ C","D E F♯ G A B C♯","E♭ F G A♭ B♭ C D",
            "E F♯ G♯ A B C♯ D♯","F G A B♭ C D E","F♯ G♯ A♯ B C♯ D♯ E♯","G A B C D E F♯",
            "A♭ B♭ C D♭ E♭ F G","A B C♯ D E F♯ G♯","B♭ C D E♭ F G A","B C♯ D♯ E F♯ G♯ A♯"};
        String[] minor={"C D E♭ F G A♭ B♭","C♯ D♯ E F♯ G♯ A B","D E F G A B♭ C","D♯ E♯ F♯ G♯ A♯ B C♯",
            "E F♯ G A B C D","F G A♭ B♭ C D♭ E♭","F♯ G♯ A B C♯ D E","G A B♭ C D E♭ F",
            "G♯ A♯ B C♯ D♯ E F♯","A B C D E F G","B♭ C D♭ E♭ F G♭ A♭","B C♯ D E F♯ G A"};
        for(int k=0;k<12;k++)for(int d=0;d<7;d++){
            assertEquals(major[k].split(" ")[d],spell(MAJOR.get(k),d,IONIAN[d]));
            assertEquals(minor[k].split(" ")[d],spell(MINOR.get(k),d,AEOLIAN[d]));
        }
        assertEquals("F♯♯",spell("G♯",6,11));
        assertEquals("B♭♭",spell("D♭",5,8));
    }
    @Test void thousandProgressions(){
        var rng=new Random(317);
        var seen=new HashSet<List<String>>();
        for(int count=0;count<1000;count++){
            var phrase=Music.progression(rng);
            var sequence=phrase.numerals();
            seen.add(sequence);
            assertTrue(sequence.size()>=2&&(sequence.size()<=8||sequence.equals(SONGS.getLast())));
            assertEquals(0,phrase.beats()*sequence.size()%(phrase.meter().equals("4/4")?4:3));
            for(int i=0;i<sequence.size();i++){
                var f=FUNCTIONS.get(sequence.get(i));
                var pitches=phrase.tones().get(i);
                assertEquals((phrase.key()+f.shift())%12,pitches.getFirst()%12);
                var want=new TreeSet<Integer>();var got=new TreeSet<Integer>();
                for(int n:FORMS[f.quality()])want.add((phrase.key()+f.shift()+n)%12);
                for(int j=0;j<4;j++){
                    int pitch=pitches.get(j);
                    assertTrue(pitch>=40&&pitch<=81);
                    got.add(pitch%12);
                    if(i>0)assertTrue(Math.abs(pitch-phrase.tones().get(i-1).get(j))<=12);
                }
                assertEquals(want,got);
                if(i>0&&!SONGS.contains(sequence))assertTrue(NEXT.get(sequence.get(i-1)).contains(sequence.get(i)));
            }
        }
        assertTrue(seen.containsAll(SONGS));
    }
    @Test void everyStageGeneratesAnswerableQuestions()throws Exception{
        var rules=rules();
        var engine=new Lesson(new Random(61),rules);
        for(String t:Lesson.TRACKS)for(int l=1;l<=rules.levels().get(t);l++)for(String target:Lesson.options(t,l)){
            var p=engine.generate(new Item(t,target),l,2,false,100);
            assertTrue(p.choices().containsAll(p.expected()));
            assertTrue(Lesson.CATALOG.containsAll(p.choices()));
            assertEquals(p.tones().size(),p.render(p.expected()).size());
            if(t.equals("absolute")){assertEquals(1,p.tones().size());assertEquals(0,p.replays());assertTrue(p.deadline()>=1500);}
        }
    }
    @Test void masteryAndCalendar()throws Exception{
        var r=rules();var s=new State();
        var date=LocalDate.of(2026,3,7);
        var history=new ArrayList<Day>();
        for(int i=0;i<40;i++){
            LocalDate d=date.plusDays(i/15);
            s.update(d,true,"IV",1300,r);
            history.add(new Day(d,true));
        }
        assertEquals(8,s.effectiveHalfLife(r));
        assertTrue(s.metrics(date.plusDays(2),r).mastered());
        assertEquals(.5,s.metrics(date.plusDays(10),r).due(),.000001);
        assertTrue(Adaptive.promotes(history,r));
        assertFalse(Adaptive.promotes(history.subList(1,40),r));
        assertFalse(Adaptive.promotes(Collections.nCopies(40,new Day(date,true)),r));
        var zone=ZoneId.of("America/New_York");
        assertEquals(23,Duration.between(date.plusDays(1).atStartOfDay(zone),date.plusDays(2).atStartOfDay(zone)).toHours());
        assertEquals(25,Duration.between(LocalDate.of(2026,11,1).atStartOfDay(zone),LocalDate.of(2026,11,2).atStartOfDay(zone)).toHours());
    }
    @Test void confusionSimulation()throws Exception{
        var r=rules();var date=LocalDate.of(2026,3,1);
        var rng=new Random(42);var state=new State();
        for(int i=0;i<20;i++)state.update(date.plusDays(i/5),i%4!=0,"ii",1800,r);
        var m=state.metrics(date.plusDays(4),r);
        assertEquals(.25,m.confusion());
        assertEquals("ii",state.confusion());
        var p=new Plan();p.levels.put("progressions",7);
        var iv=new Item("progressions","IV");
        p.build(Plan.Kind.regular,"progressions",Map.of(iv.code(),state),date,r,rng);
        p.items.set(0,iv);
        var q=p.question(0,r,rng);
        p.advance(0,q,false,state,r,date,Clock.systemUTC());
        assertEquals(6,p.contrasts.size());
        assertEquals("ii",p.items.get(1).target());
        System.out.println("IV vs ii seed 42 "+m+" contrasts="+p.items.subList(1,7));
    }
    @Test void gradualGatesAndSessionLimits()throws Exception{
        var r=rules();var d=LocalDate.of(2026,1,1);
        var rows=new ArrayList<>(Collections.nCopies(6,new Day(d,true)));
        rows.addAll(Collections.nCopies(4,new Day(d,false)));
        assertTrue(Adaptive.gate(1,r).met(rows));
        assertFalse(Adaptive.gate(2,r).met(rows));
        assertFalse(Adaptive.gate(5,r).met(Collections.nCopies(20,new Day(d,true))));
        for(String track:Lesson.TRACKS){
            assertEquals(12,r.levels().get(track));
            var p=new Plan();p.build(Plan.Kind.regular,track,Map.of(),d,r,new Random(2));
            assertEquals(10,p.items.size());
        }
    }
    @Test void dailyOrderAndStaircase()throws Exception{
        var rules=rules();var rng=new Random(1);var d=LocalDate.now();
        var plan=new Plan();plan.build(Plan.Kind.daily,"notes",Map.of(),d,rules,rng);
        assertEquals(12,plan.items.size());
        for(int seed=0;seed<100;seed++){
            var dayPlan=new Plan();
            dayPlan.build(Plan.Kind.daily,"notes",Map.of(),d,rules,new Random(seed));
            assertEquals(6,dayPlan.items.stream().map(i->i.track()).distinct().count());
        }
        assertTrue(plan.items.subList(0,2).stream().allMatch(i->i.track().equals("absolute")));
        for(int i=1;i<12;i++)assertNotEquals(plan.items.get(i-1),plan.items.get(i));
        var fine=new Plan();fine.build(Plan.Kind.regular,"fine",Map.of(),d,rules,rng);
        for(int i=0;i<2;i++)fine.advance(i,fine.question(i,rules,rng),true,null,rules,d,Clock.systemUTC());
        assertEquals(90,fine.cents);
        fine.advance(2,fine.question(2,rules,rng),false,null,rules,d,Clock.systemUTC());
        assertEquals(100,fine.cents);
        assertEquals(1,fine.reversals);
    }
}
