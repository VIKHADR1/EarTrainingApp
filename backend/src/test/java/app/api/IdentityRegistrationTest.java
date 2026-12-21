package app.api;

import app.telemetry.Limits;
import java.time.Clock;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE;

class IdentityRegistrationTest {
    @Test void registrationIsRejectedWhenTheSafeguardIsDisabled(){
        var clock=Clock.systemUTC();
        var identity=new Identity(null,new BCryptPasswordEncoder(),null,null,new Limits(clock),null,clock);
        identity.signupEnabled=false;
        var credentials=new Identity.Credentials("player@example.test","password123","Player","Asia/Bangkok",true,true);

        var error=assertThrows(ResponseStatusException.class,()->identity.signup(
            credentials,new MockHttpServletRequest(),new MockHttpServletResponse()));
        assertEquals(SERVICE_UNAVAILABLE,error.getStatusCode());
    }
}
