package app.theory;

import java.util.*;
import java.util.random.RandomGenerator;
import java.util.stream.IntStream;

public final class Music {
    private Music() {}
    public static final List<String> NOTES = List.of("C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B");
    public static final List<String> MAJOR = List.of("C","D♭","D","E♭","E","F","F♯","G","A♭","A","B♭","B");
    public static final List<String> MINOR = List.of("C","C♯","D","D♯","E","F","F♯","G","G♯","A","B♭","B");
    public static final List<String> INTERVALS = List.of("Minor second","Major second","Minor third","Major third","Perfect fourth","Tritone","Perfect fifth","Minor sixth","Major sixth","Minor seventh","Major seventh","Octave");
    public static final List<String> QUALITIES = List.of("Major","Minor","Diminished","Augmented","Sus2","Sus4","Major 7","Dominant 7","Minor 7","Half-diminished 7","Diminished 7");
    public static final int[][] FORMS = {{0,4,7},{0,3,7},{0,3,6},{0,4,8},{0,2,7},{0,5,7},{0,4,7,11},{0,4,7,10},{0,3,7,10},{0,3,6,10},{0,3,6,9}};
    public static final int[] IONIAN={0,2,4,5,7,9,11}, AEOLIAN={0,2,3,5,7,8,10};
    private static final String LETTERS="CDEFGAB";

    public static String spell(String tonic, int degree, int semitones) {
        int letter = LETTERS.indexOf(tonic.charAt(0));
        int pitch = IONIAN[letter] + semitones;
        for (int i=1; i<tonic.length(); i++) pitch += "♯#".indexOf(tonic.charAt(i))>=0 ? 1 : -1;
        int target=Math.floorMod(letter+degree,7);
        int accidental=Math.floorMod(pitch-IONIAN[target]+6,12)-6;
        return LETTERS.charAt(target)+(accidental<0?"♭":"♯").repeat(Math.abs(accidental));
    }

    public static List<Integer> voice(int root,int quality,int inversion) {
        int[] shape=FORMS[quality];
        return IntStream.range(0,shape.length).map(i->root+shape[i]+(i<inversion?12:0)).sorted().boxed().toList();
    }

    public record Function(int degree,int shift,int quality) {}
    public static final Map<String,Function> FUNCTIONS = Map.ofEntries(
        Map.entry("I",new Function(0,0,0)),Map.entry("ii",new Function(1,2,1)),
        Map.entry("iii",new Function(2,4,1)),Map.entry("IV",new Function(3,5,0)),
        Map.entry("V",new Function(4,7,0)),Map.entry("vi",new Function(5,9,1)),
        Map.entry("i",new Function(0,0,1)),Map.entry("♭VI",new Function(5,8,0)),
        Map.entry("♭III",new Function(2,3,0)),Map.entry("♭VII",new Function(6,10,0)),
        Map.entry("iv",new Function(3,5,1)),Map.entry("V/V",new Function(1,2,7)),
        Map.entry("V/vi",new Function(2,4,7)),Map.entry("I7",new Function(0,0,7)),
        Map.entry("IV7",new Function(3,5,7)),Map.entry("V7",new Function(4,7,7)));
    public static final List<String> ROMANS=List.of("I","ii","iii","IV","V","vi","iv","V/V","V/vi","i","♭VI","♭III","♭VII","I7","IV7","V7");
    public static final List<List<String>> SONGS=List.of(
        List.of("I","V","vi","IV"),List.of("vi","IV","I","V"),List.of("I","vi","IV","V"),
        List.of("ii","V","I"),List.of("i","♭VI","♭III","♭VII"),
        List.of("I7","I7","I7","I7","IV7","IV7","I7","I7","V7","IV7","I7","V7"));
    // Repeated destinations give cadences more weight.
    public static final Map<String,List<String>> NEXT=Map.ofEntries(
        Map.entry("I",List.of("IV","IV","V","V","vi","ii","iii","V/V","iv")),
        Map.entry("ii",List.of("V","V","V","V/vi")),Map.entry("iii",List.of("vi","IV")),
        Map.entry("IV",List.of("V","V","I","ii","iv")),Map.entry("V",List.of("I","I","I","vi")),
        Map.entry("vi",List.of("IV","IV","ii","V")),Map.entry("iv",List.of("I")),
        Map.entry("V/V",List.of("V")),Map.entry("V/vi",List.of("vi")));

    public static List<String> walk(RandomGenerator rng, List<String> allowed, String first, int count) {
        List<String> out=new ArrayList<>(List.of(first));
        while(out.size()<count){
            var choices=NEXT.get(out.getLast()).stream().filter(allowed::contains).toList();
            out.add(choices.get(rng.nextInt(choices.size())));
        }
        return out;
    }

    public record Phrase(List<String> numerals,int key,String meter,int bpm,double beats,List<List<Integer>> tones) {}
    public static Phrase progression(RandomGenerator rng) {
        var pattern = rng.nextBoolean()? SONGS.get(rng.nextInt(SONGS.size())) :
            walk(rng,ROMANS.subList(0,9),"I",rng.nextInt(2,9));
        int key=rng.nextInt(12);
        String meter=List.of("4/4","3/4","6/8").get(rng.nextInt(3));
        double beats=meter.startsWith("4")?4:3;
        if(pattern.size()%2==0 && pattern.size()!=12 && rng.nextBoolean()) beats/=2;
        return new Phrase(pattern,key,meter,rng.nextInt(68,129),beats,lead(pattern,key,0));
    }

    // Keep the specified chord member lowest, then minimize motion for each upper voice.
    public static List<List<Integer>> lead(List<String> pattern,int key,int inversion) {
        var out=new ArrayList<List<Integer>>();
        int[] previous={45,57,63,69};
        for(String symbol:pattern){
            var f=FUNCTIONS.get(symbol);
            int root=key+f.shift();
            int[] shape=FORMS[f.quality()];
            int bass=40+Math.floorMod(root+shape[inversion]-40,12);
            List<Integer> best=null;
            int cost=Integer.MAX_VALUE;
            for(int a=52;a<=68;a++)for(int b=a+1;b<=75;b++)for(int c=b+1;c<=81;c++){
                int next=Math.abs(a-previous[1])+Math.abs(b-previous[2])+Math.abs(c-previous[3]);
                if(next>=cost || c-a>19) continue;
                int mask=0,want=0;
                for(int n:shape)want|=1<<((root+n)%12);
                for(int n:new int[]{bass,a,b,c})mask|=1<<(n%12);
                if(mask==want){cost=next;best=List.of(bass,a,b,c);}
            }
            if(best==null)throw new IllegalArgumentException("Unplayable chord");
            out.add(best);
            previous=best.stream().mapToInt(Integer::intValue).toArray();
        }
        return out;
    }
}
