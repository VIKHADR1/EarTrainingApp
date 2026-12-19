package app.curriculum;

import app.adaptive.Adaptive.Item;
import app.common.Rules;
import java.util.*;
import java.util.random.RandomGenerator;
import static app.theory.Music.*;

public final class Lesson {
    public static final List<String> RELATIVE=List.of("notes","octaves","intervals","chords","progressions");
    public static final List<String> TRACKS=List.of("notes","octaves","intervals","chords","progressions","absolute","fine");
    public static final List<String> NATURALS=List.of("C","G","E","D","A","F","B");
    public static final List<String> INVERSIONS=List.of("Root position","First inversion","Second inversion","Third inversion");
    public static final List<String> REGISTERS=List.of("C2","C3","C4","C5","C6");
    public static final List<String> BASS=List.of("1","2","3","4","5","6","7");
    public static final List<String> CATALOG;
    static {
        var labels=new LinkedHashSet<>(NOTES);
        for(var group:List.of(INTERVALS,QUALITIES,INVERSIONS,ROMANS,REGISTERS,BASS,
            List.of("Octave","Other interval","Higher","Lower")))labels.addAll(group);
        for(boolean minor:List.of(true,false))for(String key:minor?MINOR:MAJOR)
            for(int d=0;d<7;d++)labels.add(spell(key,d,(minor?AEOLIAN:IONIAN)[d]));
        CATALOG=List.copyOf(labels);
    }
    private final RandomGenerator random;
    private final Rules rules;
    public Lesson(RandomGenerator random,Rules rules){this.random=random;this.rules=rules;}
    private <T> T pick(List<T> options){return options.get(random.nextInt(options.size()));}
    public static List<String> options(String track,int level){
        return switch(track){
            case "notes" -> level==1?List.of("C","E","G"):level==2?List.of("C","D","E","F","G","A","B"):NOTES;
            case "absolute" -> level>=5?NOTES:NATURALS.subList(0,new int[]{0,2,3,5,7}[level]);
            case "octaves" -> level==1?List.of("Octave","Other interval"):REGISTERS;
            case "intervals" -> level==1?List.of("Major third","Perfect fifth","Octave"):INTERVALS;
            case "chords" -> level>=4?INVERSIONS:QUALITIES.subList(0,level==1?2:level==2?6:11);
            case "progressions" -> level==1?NOTES:level==2?List.of("1","2","4","5","6"):
                level==3?List.of("I","IV","V"):level<=5?List.of("I","ii","IV","V","vi"):ROMANS.subList(0,9);
            case "fine" -> List.of("Higher","Lower");
            default -> throw new IllegalArgumentException("Unknown track");
        };
    }
    public record Problem(String track, int level, String prompt,List<String> choices,List<String> expected,
        List<List<Double>> tones, Map<String,List<Double>> examples,String hint,String key,int bpm,
        String meter,double beats,int replays,int deadline,List<String> names,String target,boolean contrast) {
        public List<List<Double>> render(List<String> answers){
            var out=new ArrayList<>(tones.subList(0,tones.size()-expected.size()));
            for(String answer:answers)out.add(examples.get(answer));
            return out;
        }
        public String cue(List<String> given){
            for(int i=0;i<expected.size();i++){
                String a=given.get(i),b=expected.get(i);
                if(a.equals(b))continue;
                if(a.isEmpty())return "Time ran out. Sing "+b+" with the recording.";
                String cue=switch(track){
                    case "intervals" -> "Count "+(INTERVALS.indexOf(b)+1)+" semitones instead of "+(INTERVALS.indexOf(a)+1)+".";
                    case "chords" -> level>=4?"Follow the bass to chord tone "+(choices.indexOf(b)+1)+".":
                        "Sing the chord tones in semitones above the root "+Arrays.toString(FORMS[QUALITIES.indexOf(b)])+".";
                    case "progressions" -> level>2?"Listen for "+names.get(i)+" in position "+(i+1)+". Hum the bass before naming the chord.":hint;
                    case "octaves" -> level==1?"An octave doubles or halves the frequency. Sing the first note in the next register.":
                        "Move "+Math.abs(choices.indexOf(b)-choices.indexOf(a))+" octaves "+(choices.indexOf(b)>choices.indexOf(a)?"up.":"down.");
                    case "fine" -> "The second pitch moves "+(b.equals("Higher")?"up":"down")+" by "+Math.round(Math.abs(tones.getLast().getFirst()-tones.getFirst().getFirst())*100)+" cents.";
                    default -> {
                        int d=(int)Math.round(examples.get(b).getFirst()-examples.get(a).getFirst());
                        yield "Sing "+Math.abs(d)+(Math.abs(d)==1?" semitone":" semitones")+(d>0?" up.":" down.");
                    }
                };
                return a+" → "+b+". "+cue;
            }
            return hint;
        }
    }
    private static List<Double> group(List<Integer> notes){return notes.stream().map(Integer::doubleValue).toList();}
    public Problem generate(Item item,int level,int ladder,boolean repair,int cents){
        String track=item.track(),target=item.target();
        List<String> choices=options(track,level);
        if(!choices.contains(target))target=pick(choices);
        String answer=target,prompt,hint;
        var examples=new LinkedHashMap<String,List<Double>>();
        var tones=new ArrayList<List<Double>>();
        var expected=new ArrayList<String>();
        var names=new ArrayList<String>();
        int key=random.nextInt(12),root=48+key;
        String keyName=MAJOR.get(key);
        int bpm=repair?60:random.nextInt(72,95)+Math.min(ladder,4)*7;
        int replays=ladder>=6?1:3,deadline=0;
        String meter="4/4";
        double beats=1;
        switch(track){
            case "absolute" -> {
                prompt="What note do you hear?";
                hint="Picture the note on your instrument before singing it.";
                keyName="";
                int register=level>=6?random.nextInt(3,6)*12+12:60;
                for(String s:choices)examples.put(s,List.of((double)register+NOTES.indexOf(s)));
                replays=0;
                deadline=Math.max(rules.minimumDeadline(),rules.deadline()-(level-1)*rules.deadlineStep());
            }
            case "notes" -> {
                boolean minor=level>=4&&random.nextBoolean();
                if(level<4){key=0;root=60;keyName="C";}
                if(minor)keyName=MINOR.get(key);
                int[] scale=minor?AEOLIAN:IONIAN;
                prompt="Which "+(level==5?"notes":"note")+" do you hear in "+keyName+(minor?" minor?":" major?");
                hint="Hum the last chord’s root, then sing up the scale to the melody.";
                for(String chord:List.of("IV","V","I")){
                    var f=FUNCTIONS.get(chord);
                    tones.add(group(voice(root+f.shift(),minor&&!chord.equals("V")?1:0,0)));
                }
                if(level<3){
                    var spellings=new ArrayList<String>();
                    for(String s:choices){
                        int degree="CDEFGAB".indexOf(s);
                        String label=spell(keyName,degree,scale[degree]);
                        spellings.add(label);
                        examples.put(label,List.of((double)root+scale[degree]));
                        if(s.equals(target))answer=label;
                    }
                    choices=spellings;
                } else {
                    int base=level>=4?48+12*random.nextInt(3):60;
                    for(String s:choices)examples.put(s,List.of((double)base+NOTES.indexOf(s)));
                }
                if(level==5){
                    expected.add(answer);
                    int n=random.nextInt(2,5);
                    while(expected.size()<n)expected.add(pick(choices));
                }
            }
            case "octaves" -> {
                if(level==1){
                    prompt="Is the second note an octave away?";
                    hint="Try singing the first pitch an octave higher or lower.";
                    tones.add(List.of((double)root));
                    int direction=random.nextBoolean()?1:-1;
                    examples.put("Octave",List.of((double)root+direction*12));
                    examples.put("Other interval",List.of((double)root+direction*pick(List.of(5,7,10,11))));
                }else{
                    prompt=level==2?"Which C follows middle C?":"Which register is this C in?";
                    hint="C2 has a low, resonant sound. C6 sounds light and high.";
                    if(level==2)tones.add(List.of(60d));
                    for(String s:choices)examples.put(s,List.of(36d+12*REGISTERS.indexOf(s)));
                }
            }
            case "intervals" -> {
                int direction=level==3?-1:1;
                prompt="What "+(level==4?"harmonic":direction==1?"ascending":"descending")+" interval do you hear?";
                hint="Sing the distance between the two pitches, starting with the lower note.";
                if(level!=4)tones.add(List.of((double)root));
                for(String s:choices){
                    double pitch=root+direction*(INTERVALS.indexOf(s)+1);
                    examples.put(s,level==4?List.of((double)root,pitch):List.of(pitch));
                }
            }
            case "chords" -> {
                boolean inversion=level>=4;
                int quality=inversion?pick(List.of(6,7,8,9)):QUALITIES.indexOf(target);
                prompt=inversion?"What is the chord’s inversion?":"What chord quality do you hear?";
                hint=inversion?"Sing the lowest note and place it in the chord.":"Listen for the size of the third and the color of the fifth.";
                for(String s:choices){
                    var pitches=new ArrayList<>(voice(root,inversion?quality:QUALITIES.indexOf(s),inversion?choices.indexOf(s):0));
                    if(level==5){pitches.set(1,pitches.get(1)+12);Collections.sort(pitches);}
                    examples.put(s,group(pitches));
                }
                int bass=examples.get(answer).getFirst().intValue()%12;
                names.add(keyName+" "+QUALITIES.get(quality)+(bass==key?"":" / "+NOTES.get(bass)));
            }
            case "progressions" -> {
                hint="Hum the bass of each chord, then sing the note that feels like home.";
                if(level==1){
                    prompt="Which note feels like home?";
                    tones.addAll(lead(List.of("IV","V"),NOTES.indexOf(answer),0).stream().map(Lesson::group).toList());
                    for(String s:choices)examples.put(s,group(lead(List.of("I"),NOTES.indexOf(s),0).getFirst()));
                    keyName=MAJOR.get(NOTES.indexOf(answer));
                }else if(level==2){
                    prompt="What bass degree follows the tonic?";
                    tones.add(group(voice(root,0,0)));
                    for(String s:choices)examples.put(s,List.of((double)root+IONIAN[Integer.parseInt(s)-1]-12));
                }else{
                    prompt="Which progression do you hear in "+keyName+"?";
                    int inversion=level>=5&&!repair?random.nextInt(3):0;
                    List<String> pattern;
                    if(repair)pattern=List.of(answer);
                    else if(level==7&&random.nextBoolean()){
                        pattern=SONGS.get(3);
                        target=pattern.getFirst();
                    }else if(level>=6&&random.nextInt(4)==0){
                        pattern=pick(SONGS);
                        choices=ROMANS;
                        target=pattern.getFirst();
                        if(target.equals("i")){keyName=MINOR.get(key);prompt="Which progression do you hear in "+keyName+" minor?";}
                    } else pattern=walk(random,choices,answer,random.nextInt(2,level<5?5:9));
                    meter=pick(List.of("4/4","3/4","6/8"));
                    beats=meter.equals("4/4")?4:3;
                    if(pattern.size()%2==0&&pattern.size()!=12&&random.nextBoolean())beats/=2;
                    expected.addAll(pattern);
                    for(String s:choices)examples.put(s,group(lead(List.of(s),key,inversion).getFirst()));
                    for(var chord:lead(pattern,key,inversion))tones.add(group(chord));
                    for(String s:pattern){
                        var f=FUNCTIONS.get(s);
                        String label=spell(keyName,f.degree(),f.shift());
                        int bass=(key+f.shift()+FORMS[f.quality()][inversion])%12;
                        names.add(label+(f.quality()==1?"m":f.quality()==7?"7":"")+(inversion==0?"":"/"+NOTES.get(bass)));
                    }
                    if(level==8)replays=0;
                }
            }
            case "fine" -> {
                prompt="Is the second pitch higher or lower?";
                hint="Imagine the first pitch continuing under the second.";
                tones.add(List.of((double)root));
                examples.put("Higher",List.of(root+cents/100.0));
                examples.put("Lower",List.of(root-cents/100.0));
            }
            default -> throw new IllegalArgumentException("Unknown track");
        }
        if(expected.isEmpty())expected.add(answer);
        if(!track.equals("progressions")||level<=2)for(String s:expected)tones.add(examples.get(s));
        return new Problem(track,level,prompt,choices,expected,tones,examples,hint,keyName,bpm,meter,beats,replays,deadline,names,target,repair);
    }
}
