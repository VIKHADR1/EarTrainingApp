package app.session;

import app.adaptive.Adaptive.*;
import app.adaptive.Adaptive;
import app.auth.*;
import app.common.Rules;
import app.curriculum.*;
import app.curriculum.Lesson.Problem;
import app.curriculum.Plan.Kind;
import app.theory.Music;
import jakarta.validation.constraints.*;
import java.time.*;
import java.util.*;
import java.util.random.RandomGenerator;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
public class Training {
    private final JdbcTemplate db;
    private final Accounts accounts;
    private final ObjectMapper json;
    private final Clock clock;
    private final Rules rules;
    private final RandomGenerator random=new java.security.SecureRandom();

    public Training(JdbcTemplate db,Accounts accounts,ObjectMapper json,Clock clock,Rules rules){
        this.db=db;this.accounts=accounts;this.json=json;this.clock=clock;this.rules=rules;
    }
    public record Start(@NotNull Kind kind,@NotNull @Pattern(regexp="notes|octaves|intervals|chords|progressions|absolute|fine") String track) {}
    public record Session(UUID id,int total) {}
    public record Answer(@NotNull UUID questionId,@NotEmpty @Size(max=12) List<@NotNull @Size(max=50) String> answers,
                         @Min(0) @Max(600000) int responseMs) {}
    public record View(UUID sessionId,UUID questionId,String track,int level,int index,int total,
        String prompt,List<Integer> options,int slots,List<List<Double>> tones,int bpm,String meter,double beats,
        int replays,int deadline,boolean hinted,String hint) {}
    public record Result(String id,String given,String correct,boolean passed,double seconds,double practiceSeconds,LocalDate day,int level,
                         boolean hinted,String cue,List<String> names,List<List<Double>> comparison,boolean complete,int total) {}
    public record Skill(String code,int attempts,double mastery,boolean mastered,String confused,double priority) {}
    public record Progress(List<Result> history,List<Result> benchmarks,Map<String,Integer> levels,List<Skill> skills,
        Map<String,Adaptive.Gate> gates,LocalDate today,String recommended,UUID daily,int dailyPosition,int dailyTotal) {}
    public record Entry(UUID id,int index,Plan plan) {}
    public record Current(UUID id,Problem problem,int plays,boolean hinted) {}
    private static ResponseStatusException missing(){return new ResponseStatusException(NOT_FOUND,"Practice session not found.");}
    private static ResponseStatusException conflict(){return new ResponseStatusException(CONFLICT,"This question is no longer active.");}
    private LocalDate today(UUID user){
        var account=accounts.findLockedById(user).orElseThrow(Training::missing);
        return LocalDate.now(clock.withZone(ZoneId.of(json.readTree(account.settings).get("zone").asString())));
    }
    private Map<String,State> states(UUID user){
        Map<String,State> states=new TreeMap<>();
        db.query("select skill_item_id,state from user_skill_state where user_id=?",rs->{
            states.put(rs.getString(1),json.readValue(rs.getString(2),State.class));
        },user);
        return states;
    }
    private List<Result> history(UUID user,UUID session,boolean benchmark){
        return db.query("""
            select sub.response from submission sub join question q on sub.question_id=q.id
            join attempt a on a.question_id=q.id and a.slot=0 join session s on s.id=q.session_id where sub.user_id=? and (cast(? as uuid) is null or s.id=?)
            and (s.kind='benchmark')=? order by a.created_at,q.sequence_no
            """,(rs,i)->json.readValue(rs.getString(1),Result.class),user,session,session,benchmark);
    }
    private Map<String,Integer> levels(UUID user,List<Result> results){
        Map<String,Integer> levels=new HashMap<>();
        var placement=db.query("select plan from session where user_id=? and kind='placement' and status='COMPLETED' order by finished_at desc limit 1",
            (rs,i)->json.readValue(rs.getString(1),Plan.class),user);
        if(!placement.isEmpty())levels.putAll(placement.getFirst().levels);
        for(String track:Lesson.TRACKS){
            int level=levels.getOrDefault(track,1);
            var days=new ArrayList<Day>();
            for(Result result:results)if(result.id.equals(track)&&result.level==level){
                days.add(new Day(result.day,result.passed));
                if(level<rules.levels().get(track)&&Adaptive.gate(level,rules).met(days)){level++;days.clear();}
            }
            levels.put(track,level);
        }
        return levels;
    }
    private Optional<Entry> daily(UUID user,LocalDate day){
        return db.query("select id,position,plan from session where user_id=? and practice_day=? and kind='daily' and status!='ABANDONED' order by started_at desc limit 1",
            (rs,i)->new Entry(rs.getObject(1,UUID.class),rs.getInt(2),json.readValue(rs.getString(3),Plan.class)),user,day).stream().findFirst();
    }
    public Progress progress(UUID user){
        LocalDate day=today(user);
        var results=history(user,null,false);
        var list=new ArrayList<Skill>();
        states(user).forEach((code,s)->{
            var m=s.metrics(day,rules);
            list.add(new Skill(code,s.attempts,m.mastery(),m.mastered(),s.confusion(),m.priority()));
        });
        list.sort(Comparator.comparingDouble(Skill::priority).reversed());
        var daily=daily(user,day);
        String recommended=list.stream().map(s->s.code.split(":")[0]).filter(Lesson.RELATIVE::contains).findFirst().orElse("notes");
        var current=levels(user,results);
        var gates=new HashMap<String,Adaptive.Gate>();
        current.forEach((track,level)->{
            if(level<rules.levels().get(track))gates.put(track,Adaptive.gate(level,rules));
        });
        return new Progress(results,history(user,null,true),current,list,gates,day,
            recommended,daily.map(Entry::id).orElse(null),daily.map(Entry::index).orElse(0),daily.map(e->e.plan.items.size()).orElse(0));
    }
    public Session start(UUID user,Start start){
        LocalDate day=today(user);
        if(start.kind==Kind.preview)throw new ResponseStatusException(BAD_REQUEST);
        if(start.kind==Kind.daily){
            var current=daily(user,day);
            if(current.isPresent()&&current.get().plan.items.size()<=12){
                var e=current.get();
                if(e.plan.finished)throw new ResponseStatusException(CONFLICT,"Daily practice complete. Choose a track to continue.");
                return new Session(e.id,e.plan.items.size());
            }
        }
        if(start.kind==Kind.benchmark&&Boolean.TRUE.equals(db.queryForObject("""
            select exists(select 1 from session where user_id=? and kind='benchmark' and status='COMPLETED'
            and practice_day>=? and practice_day<?)
            """,Boolean.class,user,day.withDayOfMonth(1),day.withDayOfMonth(1).plusMonths(1))))
            throw new ResponseStatusException(CONFLICT,"You’ve completed this month’s benchmark.");
        var plan=new Plan();
        var history=history(user,null,false);
        plan.levels=levels(user,history);
        for(var t:Lesson.TRACKS){
            var recent=history.stream().filter(h->h.id.equals(t)).toList();
            int rung=0;
            for(int i=10;i<=recent.size();i+=10){
                double accuracy=recent.subList(i-10,i).stream().filter(Result::passed).count()/10d;
                rung=Math.clamp(rung+(accuracy>rules.stepUp()?1:accuracy<rules.stepDown()?-1:0),0,6);
            }
            plan.ladder.put(t,rung);
        }
        plan.build(start.kind,start.track,states(user),day,rules,random);
        UUID id=UUID.randomUUID();
        db.update("update session set status='ABANDONED',finished_at=now() where user_id=? and kind=? and status in ('CREATED','IN_PROGRESS')",user,start.kind.name());
        db.update("insert into session(id,user_id,kind,status,practice_day,plan) values(?,?,?,'CREATED',?,?)",id,user,start.kind.name(),day,json.writeValueAsString(plan));
        return new Session(id,plan.items.size());
    }
    public Plan preview(Start start){
        var plan=new Plan();
        plan.build(Kind.preview,start.track,Map.of(),LocalDate.now(clock),rules,random);
        return plan;
    }
    public Current generate(Plan plan,int index){
        return new Current(UUID.randomUUID(),plan.question(index,rules,random),0,false);
    }
    private Entry lock(UUID user,UUID id){
        return db.query("select position,plan from session where user_id=? and id=? and status in ('CREATED','IN_PROGRESS') for update",
            (rs,i)->new Entry(id,rs.getInt(1),json.readValue(rs.getString(2),Plan.class)),user,id)
            .stream().findFirst().orElseThrow(Training::missing);
    }
    public void abandon(UUID user,UUID id){
        lock(user,id);
        db.update("update session set status='ABANDONED',finished_at=now() where id=?",id);
    }
    public List<Result> summary(UUID user,UUID id){
        String kind=db.query("select kind from session where user_id=? and id=?",(rs,i)->rs.getString(1),user,id)
            .stream().findFirst().orElseThrow(Training::missing);
        return history(user,id,kind.equals("benchmark"));
    }
    private Optional<Current> current(Entry e){
        return db.query("select id,body,plays,hinted from question where session_id=? and sequence_no=?",
            (rs,i)->new Current(rs.getObject(1,UUID.class),json.readValue(rs.getString(2),Problem.class),rs.getInt(3),rs.getBoolean(4)),e.id,e.index)
            .stream().findFirst();
    }
    public static View view(Entry e,Current c){
        var p=c.problem;
        return new View(e.id,c.id,p.track(),p.level(),e.index,e.plan.items.size(),p.prompt(),p.choices().stream().map(Lesson.CATALOG::indexOf).toList(),
            p.expected().size(),p.tones(),p.bpm(),p.meter(),p.beats(),p.replays()+1-c.plays,p.deadline(),c.hinted,c.hinted?p.hint():"");
    }
    public View next(UUID user,UUID id){
        var e=lock(user,id);
        var q=current(e).orElseGet(()->{
            var created=generate(e.plan,e.index);
            var p=created.problem;
            db.update("insert into question(id,session_id,sequence_no,track,level,body) values(?,?,?,?,?,?)",
                created.id,id,e.index,p.track(),p.level(),json.writeValueAsString(p));
            db.update("update session set status='IN_PROGRESS' where id=?",id);
            return created;
        });
        return view(e,q);
    }
    public static Current action(Current c,UUID question,boolean hint){
        if(!c.id.equals(question))throw conflict();
        if(!hint&&c.plays>c.problem.replays())throw new ResponseStatusException(CONFLICT,"No replays left.");
        return new Current(c.id,c.problem,c.plays+(hint?0:1),c.hinted||hint);
    }
    public View action(UUID user,UUID id,UUID question,boolean hint){
        var e=lock(user,id);
        var c=action(current(e).orElseThrow(Training::missing),question,hint);
        db.update("update question set plays=?,hinted=?,presented_at=case when ?>0 then coalesce(presented_at,now()) else null end where id=?",c.plays,c.hinted,c.plays,c.id);
        if(c.problem.track().equals("absolute")&&!hint&&e.plan.pitchEnd==0){
            e.plan.pitchEnd=clock.millis()+300000;
            db.update("update session set plan=? where id=?",json.writeValueAsString(e.plan),id);
        }
        return view(e,c);
    }

    private State record(UUID user,Problem p,String code,boolean correct,String given,int ms,LocalDate day,Map<String,State> states){
        var s=states.computeIfAbsent(code,k->new State());
        s.update(day,correct,given,ms,rules);
        db.update("insert into skill_item(id,track) values(?,?) on conflict do nothing",code,p.track());
        db.update("insert into user_skill_state(user_id,skill_item_id,state) values(?,?,?) on conflict(user_id,skill_item_id) do update set state=excluded.state",
            user,code,json.writeValueAsString(s));
        return s;
    }
    public Result grade(UUID user,Entry e,Current q,Answer answer,LocalDate day){
        var p=q.problem;
        var given=answer.answers;
        if(!answer.questionId.equals(q.id)||q.plays<1)throw conflict();
        double elapsed=user==null?answer.responseMs/1000d:db.queryForObject(
            "select least(600,extract(epoch from (now()-presented_at))) from question where id=?",Double.class,q.id);
        // Allow enough time for the slowest playback setting plus a network round trip.
        boolean timeout=p.deadline()>0&&(answer.responseMs>=p.deadline()||elapsed*1000>p.deadline()+3000);
        if(given.size()!=p.expected().size()||given.stream().anyMatch(v->!p.choices().contains(v)&&!(timeout&&v.isEmpty())))
            throw new ResponseStatusException(BAD_REQUEST,"Select an answer for each slot.");
        var states=user==null?Map.<String,State>of():states(user);
        State first=null;
        boolean passed=true;
        for(int i=0;i<given.size();i++){
            String expected=p.expected().get(i),value=given.get(i);
            boolean hit=!q.hinted&&!timeout&&value.equals(expected);
            passed&=hit;
            if(user==null)continue;
            db.update("insert into attempt(question_id,slot,user_id,expected,answered,correct,response_ms,replay_count,key,practice_day) values(?,?,?,?,?,?,?,?,?,?)",
                q.id,i,user,expected,value,hit,answer.responseMs,q.plays-1,p.key(),day);
            if(e.plan.kind==Kind.benchmark)continue;
            String target=i==0?p.target():expected;
            String wrong=q.hinted?"Hint":timeout?"Timeout":value;
            var state=record(user,p,p.track()+":"+target,hit,wrong,answer.responseMs,day,states);
            if(i==0)first=state;
            if(p.track().equals("progressions")&&p.level()>=5){
                String mode=p.expected().contains("i")?"MIN":"MAJ";
                record(user,p,"FUNC:"+mode+":"+expected,hit,wrong,answer.responseMs,day,states);
                if(i>0)record(user,p,"TRANS:"+p.expected().get(i-1)+">"+expected,hit&&given.get(i-1).equals(p.expected().get(i-1)),
                    given.get(i-1)+">"+value,answer.responseMs,day,states);
                int bass=p.tones().get(i).getFirst().intValue()%12;
                record(user,p,"BASS:"+Music.NOTES.get(bass),hit,wrong,answer.responseMs,day,states);
            }
        }
        e.plan.advance(e.index,p,passed,first,rules,day,clock);
        return new Result(p.track(),timeout?"Timed out":String.join(" · ",given),String.join(" · ",p.expected()),passed,
            answer.responseMs/1000d,elapsed,day,p.level(),q.hinted,q.hinted?"A hint counts as a missed attempt. "+p.hint():p.cue(given),p.names(),
            passed||timeout?List.of():p.render(given),e.plan.finished,e.plan.items.size());
    }
    public Result submit(UUID user,UUID id,UUID key,Answer answer){
        var day=today(user);
        var previous=db.query("""
            select s.response,q.id,q.session_id from submission s join question q on s.question_id=q.id
            where s.user_id=? and s.idempotency_key=?
            """,(rs,i)->{
                if(!rs.getObject(2).equals(answer.questionId)||!rs.getObject(3).equals(id))throw conflict();
                return json.readValue(rs.getString(1),Result.class);
            },user,key);
        if(!previous.isEmpty())return previous.getFirst();
        var e=lock(user,id);
        var question=current(e).orElseThrow(Training::conflict);
        var result=grade(user,e,question,answer,day);
        db.update("insert into submission(user_id,idempotency_key,question_id,response) values(?,?,?,?)",user,key,question.id,json.writeValueAsString(result));
        db.update("update session set position=position+1,plan=?,status=?,finished_at=case when ? then now() end where id=?",
            json.writeValueAsString(e.plan),e.plan.finished?"COMPLETED":"IN_PROGRESS",e.plan.finished,id);
        return result;
    }
}
