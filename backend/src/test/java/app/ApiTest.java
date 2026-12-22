package app;

import java.net.*;
import java.net.http.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT,properties={"server.servlet.session.cookie.secure=false","logging.structured.format.console=","aural.signup.enabled=true","aural.frontend=https://frontend.example.test"})
class ApiTest {
    static PostgreSQLContainer pg;
    @DynamicPropertySource static void database(DynamicPropertyRegistry props){
        String url=System.getenv("TEST_DATABASE_URL");
        if(url==null){
            pg=new PostgreSQLContainer("postgres:18-alpine");
            pg.start();
            props.add("spring.datasource.url",pg::getJdbcUrl);
            props.add("spring.datasource.username",pg::getUsername);
            props.add("spring.datasource.password",pg::getPassword);
        }else{
            assertTrue(url.endsWith("_test"));
            props.add("spring.datasource.url",()->url);
        }
    }
    @LocalServerPort int port;
    @Autowired ObjectMapper json;
    @Autowired org.springframework.jdbc.core.JdbcTemplate db;
    class Browser{
        final CookieManager cookies=new CookieManager(null,CookiePolicy.ACCEPT_ALL);
        final HttpClient http=HttpClient.newBuilder().cookieHandler(cookies).build();
        String csrf;
        JsonNode send(String path,Object body,int status,String key)throws Exception{
            var req=HttpRequest.newBuilder(URI.create("http://127.0.0.1:"+port+"/api/v1/"+path));
            if(csrf!=null)req.header("X-CSRF-TOKEN",csrf);
            if(key!=null)req.header("Idempotency-Key",key);
            if(body!=null)req.header("Content-Type","application/json").method(path.equals("settings")?"PUT":"POST",HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)));
            var res=http.send(req.build(),HttpResponse.BodyHandlers.ofString());
            assertEquals(status,res.statusCode(),path+" "+res.body());
            assertTrue(res.headers().firstValue("X-Request-Id").isPresent());
            if(res.body().isEmpty())return null;
            var result=json.readTree(res.body());
            if(path.equals("bootstrap"))csrf=result.get("csrf").asString();
            return result;
        }
        JsonNode get(String path)throws Exception{return send(path,null,200,null);}
        JsonNode post(String path,Object body)throws Exception{return send(path,body,200,null);}
        JsonNode register()throws Exception{
            get("bootstrap");
            String cookie=cookies.getCookieStore().getCookies().getFirst().getValue();
            post("auth/signup",Map.of("name","Test","zone","Asia/Bangkok","email",UUID.randomUUID()+"@example.test","password",UUID.randomUUID().toString(),"acceptedTerms",true));
            assertNotEquals(cookie,cookies.getCookieStore().getCookies().getFirst().getValue());
            return get("bootstrap").get("catalog");
        }
    }
    @Test void onlyConfiguredFrontendCanSendCredentialedRequests()throws Exception{
        var http=HttpClient.newHttpClient();
        for(String origin:List.of("https://frontend.example.test","https://other.example.test")){
            var req=HttpRequest.newBuilder(URI.create("http://127.0.0.1:"+port+"/api/v1/preview"))
                .header("Origin",origin)
                .header("Access-Control-Request-Method","POST")
                .header("Access-Control-Request-Headers","content-type,x-csrf-token,idempotency-key")
                .method("OPTIONS",HttpRequest.BodyPublishers.noBody()).build();
            var res=http.send(req,HttpResponse.BodyHandlers.discarding());
            if(origin.equals("https://frontend.example.test")){
                assertEquals(200,res.statusCode());
                assertEquals(origin,res.headers().firstValue("Access-Control-Allow-Origin").orElseThrow());
                assertEquals("true",res.headers().firstValue("Access-Control-Allow-Credentials").orElseThrow());
            }else{
                assertEquals(403,res.statusCode());
                assertTrue(res.headers().firstValue("Access-Control-Allow-Origin").isEmpty());
            }
        }
    }
    @Test void profileOwnershipAndValidation()throws Exception{
        var a=new Browser();var b=new Browser();
        a.register();b.register();
        var first=(tools.jackson.databind.node.ObjectNode)a.get("settings");
        var other=(tools.jackson.databind.node.ObjectNode)b.get("settings");
        first.put("username","EarTester").put("bio","Learning piano").put("drums",true);
        a.send("settings",first,200,null);
        assertEquals(first,a.get("bootstrap").get("settings"));
        b.send("settings",other.put("username","eartester"),409,null);
        assertEquals("",b.get("settings").get("username").asString());
        a.send("settings",first.put("avatar","bad image"),400,null);
        a.send("settings",first.put("avatar","").put("username","__"),400,null);
        a.send("settings",first.put("username",""),200,null);
        b.send("settings",other,200,null);
    }
    @Test void registrationRequiresAndRecordsLegalAcknowledgement()throws Exception{
        var browser=new Browser();
        var bootstrap=browser.get("bootstrap");
        assertTrue(bootstrap.get("registrationEnabled").asBoolean());
        var body=Map.of("name","Test","zone","Asia/Bangkok","email",UUID.randomUUID()+"@example.test",
            "password",UUID.randomUUID().toString(),"acceptedTerms",false);
        browser.send("auth/signup",body,400,null);
        var accepted=new HashMap<>(body);
        accepted.put("acceptedTerms",true);
        browser.post("auth/signup",accepted);
        var saved=browser.get("bootstrap").get("settings");
        var consent=db.queryForMap("select terms_accepted_at,terms_version,privacy_notice_version from users where email=?",
            saved.get("email").asString());
        assertNotNull(consent.get("terms_accepted_at"));
        assertEquals("2026-12-22-draft",consent.get("terms_version"));
        assertEquals("2026-12-22-draft",consent.get("privacy_notice_version"));
    }
    @Test void fullLesson()throws Exception{
        var a=new Browser();var b=new Browser();
        a.send("progress",null,401,null);
        a.send("sessions",Map.of(),403,null);
        var catalog=a.register();b.register();
        a.send("sessions",Map.of("track","notes","kind","regular","userId","another"),400,null);
        a.send("sessions",Map.of("track","notes","kind",1),400,null);
        var sid=a.post("sessions",Map.of("kind","regular","track","intervals")).get("id").asString();
        String path="sessions/"+sid+"/";
        b.send(path+"next",null,404,null);
        b.send(path+"summary",null,404,null);
        int i=0;
        while(i<60){
            var q=a.get(path+"next");
            assertEquals(q,a.get(path+"next"));
            assertFalse(q.has("expected")||q.has("correct")||q.has("key")||q.has("names"));
            String id=q.get("questionId").asString();
            String label=catalog.get(q.get("options").get(0).asInt()).asString();
            var answer=Map.of("questionId",id,"answers",List.of(label),"responseMs",760);
            if(i==0){
                a.send("attempts?session="+sid,answer,409,id);
                b.send("attempts?session="+sid,answer,404,id);
                a.post(path+"hint?question="+id,Map.of());
            }
            a.post(path+"play?question="+id,Map.of());
            var result=a.send("attempts?session="+sid,answer,200,id);
            assertEquals(result,a.send("attempts?session="+sid,answer,200,id));
            if(i==0)assertFalse(result.get("passed").asBoolean());
            i++;
            if(result.get("complete").asBoolean())break;
        }
        assertTrue(i>=10&&i<60);
        assertEquals(i,a.get(path+"summary").size());
        assertEquals(i,a.get("progress").get("history").size());
        assertEquals(0,b.get("progress").get("history").size());
        a.post("auth/logout",Map.of());
        a.send("progress",null,401,null);
    }
    @Test void benchmarkDoesNotTrain()throws Exception{
        var a=new Browser();var catalog=a.register();
        String id=a.post("sessions",Map.of("kind","benchmark","track","absolute")).get("id").asString();
        var heard=new HashSet<String>();
        for(int i=0;i<12;i++){
            var q=a.get("sessions/"+id+"/next");
            assertEquals(1,q.get("tones").size());
            String qid=q.get("questionId").asString();
            a.post("sessions/"+id+"/play?question="+qid,Map.of());
            a.send("sessions/"+id+"/play?question="+qid,Map.of(),409,null);
            var result=a.send("attempts?session="+id,Map.of("questionId",qid,"answers",List.of(catalog.get(0).asString()),"responseMs",500),200,qid);
            heard.add(result.get("correct").asString());
        }
        assertEquals(12,heard.size());
        var progress=a.get("progress");
        assertEquals(0,progress.get("history").size());
        assertEquals(0,progress.get("skills").size());
        assertEquals(12,progress.get("benchmarks").size());
        a.send("sessions",Map.of("kind","benchmark","track","absolute"),409,null);
    }
    @Test void passwordChangeRevokesOtherSessions()throws Exception{
        String mail=UUID.randomUUID()+"@example.test",password=UUID.randomUUID().toString();
        var a=new Browser();var b=new Browser();
        a.get("bootstrap");
        a.post("auth/signup",Map.of("name","Account","email",mail,"password",password,"zone","UTC","acceptedTerms",true));
        a.get("bootstrap");
        b.get("bootstrap");
        b.send("auth/signin",Map.of("email",mail,"password",UUID.randomUUID()),401,null);
        b.post("auth/signin",Map.of("email",mail,"password",password));
        b.get("progress");
        a.post("password",Map.of("current",password,"password",UUID.randomUUID()));
        b.send("progress",null,401,null);
        a.get("progress");
    }
    @Test void dailyResumeAndExpiry()throws Exception{
        var a=new Browser();a.register();
        var body=Map.of("kind","daily","track","notes");
        String id=a.post("sessions",body).get("id").asString();
        String path="sessions/"+id+"/";
        var q=a.get(path+"next");
        assertEquals("absolute",q.get("track").asString());
        String question=q.get("questionId").asString();
        a.post(path+"play?question="+question,Map.of());
        assertEquals(id,a.post("sessions",body).get("id").asString());
        assertEquals(0,a.get(path+"next").get("replays").asInt());
        var result=a.send("attempts?session="+id,Map.of("questionId",question,"answers",List.of(""),"responseMs",5000),200,question);
        assertFalse(result.get("passed").asBoolean());
        assertEquals(1,a.get("progress").get("dailyPosition").asInt());
        a.post(path+"abandon",Map.of());
        a.send(path+"next",null,404,null);
    }
    @Test void perfectPlacementThenAdvancedProgressionSlots()throws Exception{
        var a=new Browser();a.register();
        var sid=a.post("placement",Map.of()).get("id").asString();
        var path="sessions/"+sid+"/";
        var covered=new LinkedHashMap<String,Integer>();
        int slotCount=0;
        for(int i=0;i<20;i++){
            if(i==10){
                assertEquals(3,a.get("progress").get("levels").get("progressions").asInt());
                sid=a.post("sessions",Map.of("kind","regular","track","progressions")).get("id").asString();
                path="sessions/"+sid+"/";
                var fixture=new app.curriculum.Plan();
                fixture.levels.put("progressions",8);
                fixture.build(app.curriculum.Plan.Kind.regular,"progressions",Map.of(),java.time.LocalDate.now(),DomainTest.rules(),new Random(17));
                db.update("update session set plan=? where id=?",json.writeValueAsString(fixture),UUID.fromString(sid));
                slotCount=0;
            }
            var q=a.get(path+"next");
            String question=q.get("questionId").asString();
            covered.merge(q.get("track").asString(),1,Integer::sum);
            // Only the test process reads the private answer key from its own fixture.
            String problem=db.queryForObject("select body from question where id=?",String.class,UUID.fromString(question));
            var answers=json.readTree(problem).get("expected");
            assertEquals(answers.size(),q.get("slots").asInt());
            slotCount+=answers.size();
            a.post(path+"play?question="+question,Map.of());
            var result=a.send("attempts?session="+sid,Map.of("questionId",question,"answers",answers,"responseMs",1000),200,question);
            assertTrue(result.get("passed").asBoolean());
            assertEquals(i==9||i==19,result.get("complete").asBoolean());
        }
        assertEquals(Map.of("notes",2,"octaves",2,"intervals",2,"chords",2,"progressions",12),covered);
        assertEquals(slotCount,db.queryForObject("select count(*) from attempt a join question q on q.id=a.question_id where q.session_id=?",Integer.class,UUID.fromString(sid)));
        var progress=a.get("progress");
        assertEquals(3,progress.get("levels").get("progressions").asInt());
        assertTrue(progress.get("skills").toString().contains("TRANS:"));
        assertTrue(progress.get("skills").toString().contains("FUNC:"));
    }
}
