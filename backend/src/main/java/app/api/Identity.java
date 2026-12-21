package app.api;

import app.auth.*;
import app.curriculum.Lesson;
import app.telemetry.Limits;
import jakarta.servlet.http.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.time.*;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import org.slf4j.*;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.*;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;
import static org.springframework.http.HttpStatus.*;

@RestController
@RequestMapping("/api/v1")
public class Identity {
    static final Logger log=LoggerFactory.getLogger(Identity.class);
    final Accounts accounts;
    final BCryptPasswordEncoder passwords;
    final SecurityContextRepository contexts;
    final ObjectMapper json;
    final Limits limits;
    final ObjectProvider<JavaMailSender> mail;
    final Clock clock;
    final String dummy;
    @Value("${aural.signup.enabled:false}") boolean signupEnabled;
    @Value("${aural.terms.version:2026-12-20-draft}") String termsVersion;
    @Value("${aural.privacy.version:2026-12-20-draft}") String privacyNoticeVersion;
    @Value("${aural.origin}") String origin;
    @Value("${aural.from}") String from;

    public Identity(Accounts accounts,BCryptPasswordEncoder passwords,SecurityContextRepository contexts,
                    ObjectMapper json, Limits limits, ObjectProvider<JavaMailSender> mail, Clock clock){
        this.accounts=accounts;this.passwords=passwords;this.contexts=contexts;this.json=json;
        this.limits=limits;this.mail=mail;this.clock=clock;
        dummy=passwords.encode(UUID.randomUUID().toString());
    }
    @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL)
    public record Settings(@NotBlank @Size(max=80) String name,@NotBlank @Email @Size(max=254) String email,
        @NotBlank @Size(max=64) String zone,@NotNull @Pattern(regexp="Light|Dark|System") String mode,
        @NotNull @Pattern(regexp="Piano|Guitar|Voice|Strings|Wind / Brass|Other") String practiceInstrument,
        @Min(5) @Max(20) int goal,@Min(70) @Max(130) int tempo,@Min(10) @Max(100) int volume,boolean motion,boolean onboarded,
        @Pattern(regexp="|[a-zA-Z0-9_]{3,24}") String username, @Size(max=160) String bio,
        @Size(max=22000) String avatar,
        @Pattern(regexp="Grand Piano|Electric Piano|Acoustic Guitar|Nylon Guitar|Clean Electric Guitar") String playback,
        Boolean drums, Boolean pick) {}
    public record Credentials(@NotBlank @Email @Size(max=254) String email,@NotBlank @Size(min=8,max=72) String password,
                              @Size(max=80) String name,@Size(max=64) String zone,Boolean acceptedTerms,Boolean confirmedAdult) {}
    record EmailOnly(@Email @NotBlank @Size(max=254) String email) {}
    record Reset(@NotBlank @Size(max=120) String token,@NotBlank @Size(min=8,max=72) String password) {}
    record Change(@NotBlank @Size(max=72) String current,@NotBlank @Size(min=8,max=72) String password) {}
    record Bootstrap(String csrf,Settings settings,List<String> catalog,boolean registrationEnabled) {}

    @GetMapping("/health") Map<String,String> health(){return Map.of("status","ok");}
    @GetMapping("/bootstrap") Bootstrap load(CsrfToken csrf,Principal user){
        return new Bootstrap(csrf.getToken(),user==null?null:settings(user),Lesson.CATALOG,signupEnabled);
    }
    static String normalize(String email){return email.strip().toLowerCase(Locale.ROOT);}
    static void validateZone(String zone){
        if(!ZoneId.getAvailableZoneIds().contains(zone))throw new ResponseStatusException(BAD_REQUEST,"Choose a valid time zone.");
    }
    static void valid(String password){
        if(password.getBytes(StandardCharsets.UTF_8).length>72)throw new ResponseStatusException(BAD_REQUEST,"Use a password of 8 to 72 bytes.");
    }
    void throttle(String email,HttpServletRequest req){
        limits.check("auth:"+req.getRemoteAddr(),40);
        limits.check("email:"+normalize(email),8);
    }
    static ResponseStatusException denied(){
        log.warn("Authentication failed");
        return new ResponseStatusException(UNAUTHORIZED,"Unable to sign in with those details.");
    }
    Settings login(Account a,HttpServletRequest req,HttpServletResponse res){
        var old=req.getSession(false);
        if(old!=null)old.invalidate();
        var session=req.getSession(true);
        session.setAttribute("account",a.id);
        session.setAttribute("version",a.authVersion);
        var context=SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(a.id.toString(),null,List.of()));
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context,req,res);
        return json.readValue(a.settings,Settings.class);
    }
    @PostMapping("/auth/signup")
    Settings signup(@Valid @RequestBody Credentials c,HttpServletRequest req,HttpServletResponse res){
        if(!signupEnabled)throw new ResponseStatusException(SERVICE_UNAVAILABLE,
            "Account creation is paused while child privacy and safety safeguards are finalized.");
        if(!Boolean.TRUE.equals(c.confirmedAdult()))throw new ResponseStatusException(BAD_REQUEST,
            "Account registration is currently available to adults only.");
        if(!Boolean.TRUE.equals(c.acceptedTerms()))throw new ResponseStatusException(BAD_REQUEST,
            "Accept the Terms of Use and acknowledge the Privacy Notice to create an account.");
        throttle(c.email,req);valid(c.password);
        if(c.name==null||c.name.isBlank()||c.zone==null)throw new ResponseStatusException(BAD_REQUEST);
        validateZone(c.zone);
        var a=new Account();
        a.id=UUID.randomUUID();a.name=c.name.strip();a.email=normalize(c.email);
        a.passwordHash=passwords.encode(c.password);
        a.termsAcceptedAt=clock.instant();a.termsVersion=termsVersion;
        a.privacyNoticeVersion=privacyNoticeVersion;
        if(accounts.findByEmail(a.email).isPresent())throw denied();
        a.settings=json.writeValueAsString(new Settings(a.name,a.email,c.zone,"System","Piano",10,100,80,true,false,
            "","","","Grand Piano",false,false));
        accounts.saveAndFlush(a);
        return login(a,req,res);
    }
    @PostMapping("/auth/signin")
    Settings signin(@Valid @RequestBody Credentials c,HttpServletRequest req,HttpServletResponse res){
        throttle(c.email,req);valid(c.password);
        var a=accounts.findByEmail(normalize(c.email));
        if(!passwords.matches(c.password,a.map(u->u.passwordHash).orElse(dummy))||a.isEmpty())throw denied();
        return login(a.get(),req,res);
    }
    @PostMapping("/auth/logout")
    void logout(HttpSession session){session.invalidate();SecurityContextHolder.clearContext();}
    @GetMapping("/settings")
    Settings settings(Principal user){
        return json.readValue(accounts.findById(UUID.fromString(user.getName())).orElseThrow().settings,Settings.class);
    }
    @PutMapping("/settings") @Transactional
    Settings save(Principal user,@RequestBody @Valid Settings s){
        validateZone(s.zone);
        validateAvatar(s.avatar);
        if(s.goal%5!=0|| (s.tempo-70)%15!=0)throw new ResponseStatusException(BAD_REQUEST);
        var a=accounts.findLockedById(UUID.fromString(user.getName())).orElseThrow();
        if(!a.email.equals(s.email))throw new ResponseStatusException(BAD_REQUEST,"Your sign-in email cannot be changed here.");
        a.name=s.name.strip();
        a.settings=json.writeValueAsString(s);
        try { accounts.flush(); }
        catch(org.springframework.dao.DataIntegrityViolationException ex){
            throw new ResponseStatusException(CONFLICT,"That username is taken. Try another one.");
        }
        log.info("Practice settings changed");
        return s;
    }
    static void validateAvatar(String encoded){
        if(encoded==null||encoded.isEmpty())return;
        var reader=javax.imageio.ImageIO.getImageReadersByFormatName("JPEG").next();
        try(var input=new javax.imageio.stream.MemoryCacheImageInputStream(
                new java.io.ByteArrayInputStream(Base64.getDecoder().decode(encoded)))){
            reader.setInput(input);
            if(reader.getWidth(0)!=160||reader.getHeight(0)!=160)throw new IllegalArgumentException();
            reader.read(0);
        }catch(java.io.IOException|IllegalArgumentException ex){
            throw new ResponseStatusException(BAD_REQUEST,"Choose a valid profile photo.");
        }finally{reader.dispose();}
    }
    static String digest(String token){
        try{return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));}
        catch(NoSuchAlgorithmException ex){throw new IllegalStateException(ex);}
    }
    @PostMapping("/auth/forgot") @Transactional
    void forgot(@RequestBody @Valid EmailOnly body,HttpServletRequest req){
        throttle(body.email,req);
        var sender=mail.getIfAvailable();
        if(sender==null||from.isBlank())throw new ResponseStatusException(SERVICE_UNAVAILABLE,"Email delivery has not been configured. You can change your password while signed in.");
        accounts.findByEmail(normalize(body.email)).ifPresent(a->{
            String token=UUID.randomUUID().toString()+UUID.randomUUID();
            a.resetHash=digest(token);
            a.resetUntil=clock.instant().plusSeconds(1800);
            var message=new SimpleMailMessage();
            message.setTo(a.email);message.setFrom(from);message.setSubject("Reset your Aural password");
            message.setText("Use this link within 30 minutes to set your new password.\n"+origin+"/#reset="+token);
            CompletableFuture.runAsync(()->sender.send(message)).exceptionally(e->{log.warn("Reset delivery failed");return null;});
        });
    }
    void replace(Account a,String password){
        valid(password);
        a.passwordHash=passwords.encode(password);
        a.resetUntil=null;a.resetHash=null;a.authVersion++;
    }
    @PostMapping("/auth/reset") @Transactional
    void reset(@Valid @RequestBody Reset r,HttpServletRequest req){
        limits.check("reset:"+req.getRemoteAddr(),10);
        var a=accounts.findByResetHash(digest(r.token)).orElseThrow(Identity::denied);
        if(!a.resetUntil.isAfter(clock.instant()))throw denied();
        replace(a,r.password);
    }
    @PostMapping("/password") @Transactional
    void change(Principal user,@Valid @RequestBody Change c,HttpSession session){
        limits.check("change:"+user.getName(),6);
        var a=accounts.findLockedById(UUID.fromString(user.getName())).orElseThrow();
        valid(c.current);
        if(!passwords.matches(c.current,a.passwordHash))throw denied();
        replace(a,c.password);
        session.setAttribute("version",a.authVersion);
    }
}
