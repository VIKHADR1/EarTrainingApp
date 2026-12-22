package app.auth;

import app.common.Rules;
import java.io.IOException;
import java.util.*;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.slf4j.MDC;
import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.*;
import org.springframework.security.web.context.*;
import org.springframework.security.web.csrf.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.beans.factory.annotation.Value;

@Configuration
public class Security {
    @Bean
    Rules rules(org.springframework.core.env.Environment environment){
        return org.springframework.boot.context.properties.bind.Binder.get(environment).bind("practice",Rules.class).get();
    }
    @Bean BCryptPasswordEncoder encoder(){return new BCryptPasswordEncoder(12);}
    @Bean SecurityContextRepository contexts(){return new HttpSessionSecurityContextRepository();}
    @Bean SecurityFilterChain chain(HttpSecurity http,SecurityContextRepository repo,Accounts accounts,
            @Value("${aural.frontend:}") String frontend,@Value("${aural.origin}") String origin) throws Exception {
        if(!frontend.isBlank()){
            var config=new CorsConfiguration();
            config.setAllowedOrigins(List.of(frontend,origin));
            config.setAllowedMethods(List.of("GET","POST","PUT"));
            config.setAllowedHeaders(List.of("Content-Type","X-CSRF-TOKEN","Idempotency-Key"));
            config.setAllowCredentials(true);
            config.setMaxAge(600L);
            var source=new UrlBasedCorsConfigurationSource();
            source.registerCorsConfiguration("/api/v1/**",config);
            http.cors(c->c.configurationSource(source));
        }
        http.securityContext(c->c.securityContextRepository(repo))
            .csrf(c->c.csrfTokenRepository(new HttpSessionCsrfTokenRepository()))
            .requestCache(c->c.disable())
            .authorizeHttpRequests(c->c.requestMatchers("/api/v1/health","/api/v1/bootstrap","/api/v1/auth/**","/api/v1/preview/**").permitAll().anyRequest().authenticated())
            .exceptionHandling(e->e.authenticationEntryPoint((req,res,x)->problem(res,401,"Sign in required"))
                .accessDeniedHandler((req,res,x)->problem(res,403,"Request expired. Refresh and try again.")))
            .headers(h->h.contentSecurityPolicy(p->p.policyDirectives("default-src 'none'; frame-ancestors 'none'")))
            .addFilterBefore(new OncePerRequestFilter(){
                protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain) throws IOException,ServletException{
                    String id=UUID.randomUUID().toString();
                    res.setHeader("X-Request-Id",id);
                    res.setHeader("Referrer-Policy","no-referrer");
                    res.setHeader("Permissions-Policy","microphone=(), camera=(), geolocation=()");
                    try(var ignored=MDC.putCloseable("request_id",id)){
                        var session=req.getSession(false);
                        if(session!=null && session.getAttribute("account") instanceof UUID uid){
                            var account=accounts.findById(uid);
                            if(account.isEmpty()||!Objects.equals(session.getAttribute("version"),account.get().authVersion))
                                session.invalidate();
                        }
                        chain.doFilter(req,res);
                    }
                }
            },SecurityContextHolderFilter.class);
        return http.build();
    }

    static void problem(HttpServletResponse response,int code,String title)throws IOException {
        response.setStatus(code);
        response.setContentType("application/problem+json");
        response.getWriter().write("{\"status\":"+code+",\"title\":\""+title+"\"}");
    }
}
