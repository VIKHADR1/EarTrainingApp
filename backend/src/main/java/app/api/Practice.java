package app.api;

import app.curriculum.Plan.Kind;
import app.session.Training;
import app.session.Training.*;
import app.telemetry.Limits;
import jakarta.servlet.http.*;
import jakarta.validation.Valid;
import java.security.Principal;
import java.time.*;
import java.util.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@RestController
@RequestMapping("/api/v1")
public class Practice {
    private final Training training;
    private final Limits limits;
    private final Clock clock;
    public Practice(Training training,Limits limits,Clock clock){this.training=training;this.limits=limits;this.clock=clock;}
    private static UUID uid(Principal user){return UUID.fromString(user.getName());}
    @GetMapping("/progress") Progress progress(Principal user){return training.progress(uid(user));}
    @PostMapping("/sessions") Session start(@Valid @RequestBody Start body,Principal user){
        limits.check("start:"+user.getName(),40);
        return training.start(uid(user),body);
    }
    @PostMapping("/placement") Session place(Principal user){return start(new Start(Kind.placement,"notes"),user);}
    @GetMapping("/sessions/{id}/next") View next(Principal user,@PathVariable UUID id){return training.next(uid(user),id);}
    @GetMapping("/sessions/{id}/summary") List<Result> summary(Principal user,@PathVariable UUID id){return training.summary(uid(user),id);}
    @PostMapping("/sessions/{id}/abandon") void abandon(Principal user,@PathVariable UUID id){training.abandon(uid(user),id);}
    @PostMapping("/sessions/{id}/play") View play(Principal user,@PathVariable UUID id,@RequestParam UUID question){
        return training.action(uid(user),id,question,false);
    }
    @PostMapping("/sessions/{id}/hint") View hint(Principal user,@PathVariable UUID id,@RequestParam UUID question){
        return training.action(uid(user),id,question,true);
    }
    @PostMapping("/attempts") Result submit(Principal user,@RequestParam UUID session,@RequestHeader("Idempotency-Key") UUID key,
            @Valid @RequestBody Answer answer,HttpServletRequest request){
        limits.check("attempt:"+request.getRemoteAddr(),180);
        limits.check("grade:"+user.getName(),90);
        return training.submit(uid(user),session,key,answer);
    }

    // A public preview lives only in the visitor's HTTP session and cannot touch account data.
    private record Preview(Entry entry, Current current,Result last) {}
    private Preview preview(HttpSession session){
        if(session.getAttribute("preview") instanceof Preview p)return p;
        throw new ResponseStatusException(NOT_FOUND);
    }
    @PostMapping("/preview") View preview(@Valid @RequestBody Start body,HttpServletRequest request){
        limits.check("preview:"+request.getRemoteAddr(),60);
        Entry e=new Entry(UUID.randomUUID(),0,training.preview(body));
        var q=training.generate(e.plan(),0);
        request.getSession().setAttribute("preview",new Preview(e,q,null));
        return Training.view(e,q);
    }
    @PostMapping("/preview/action") View previewAction(HttpSession session,@RequestParam UUID question,@RequestParam boolean hint){
        synchronized(session){
            var p=preview(session);
            if(p.current==null)throw new ResponseStatusException(CONFLICT);
            var c=Training.action(p.current,question,hint);
            session.setAttribute("preview",new Preview(p.entry,c,p.last));
            return Training.view(p.entry,c);
        }
    }
    @PostMapping("/preview/submit") Result previewSubmit(HttpSession session,@Valid @RequestBody Answer answer){
        synchronized(session){
            var p=preview(session);
            if(p.current==null||!p.current.id().equals(answer.questionId())){
                if(answer.questionId().equals(session.getAttribute("lastPreview")))return p.last;
                throw new ResponseStatusException(CONFLICT);
            }
            var result=training.grade(null,p.entry,p.current,answer,LocalDate.now(clock));
            var e=new Entry(p.entry.id(),p.entry.index()+1,p.entry.plan());
            session.setAttribute("lastPreview",answer.questionId());
            session.setAttribute("preview",new Preview(e,result.complete()?null:training.generate(e.plan(),e.index()),result));
            return result;
        }
    }
    @GetMapping("/preview/next") View previewNext(HttpSession session){
        var p=preview(session);
        if(p.current==null)throw new ResponseStatusException(CONFLICT);
        return Training.view(p.entry,p.current);
    }
}
