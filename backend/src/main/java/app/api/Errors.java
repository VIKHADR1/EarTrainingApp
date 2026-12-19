package app.api;

import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;

@RestControllerAdvice
public class Errors {
    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<ProblemDetail> error(ResponseStatusException ex){
        var body=ProblemDetail.forStatus(ex.getStatusCode());
        var builder=ResponseEntity.status(ex.getStatusCode());
        if(ex.getReason()!=null)body.setDetail(ex.getReason());
        if(body.getStatus()==429){
            builder.header("Retry-After","60");
            body.setDetail("Too many attempts. Try again in a minute.");
        }
        return builder.body(body);
    }
    @ExceptionHandler(DataIntegrityViolationException.class)
    ProblemDetail conflict(){
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,"Unable to save that request.");
    }
}
