package app.telemetry;

import java.time.Clock;
import java.util.*;
import org.slf4j.*;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Component
public class Limits {
    private final Clock clock;
    private final Map<String,Deque<Long>> buckets=new HashMap<>();
    public Limits(Clock clock){this.clock=clock;}

    public synchronized void check(String key,int count){
        long now=clock.millis();
        if(buckets.size()>10000){
            buckets.values().removeIf(q->q.getLast()<=now-60000);
            if(buckets.size()>10000&&!buckets.containsKey(key))throw new ResponseStatusException(TOO_MANY_REQUESTS);
        }
        var bucket=buckets.computeIfAbsent(key,k->new ArrayDeque<>());
        while(!bucket.isEmpty()&&bucket.getFirst()<=now-60000)bucket.removeFirst();
        if(bucket.size()>=count){
            LoggerFactory.getLogger(Limits.class).warn("Request burst blocked");
            throw new ResponseStatusException(TOO_MANY_REQUESTS);
        }
        bucket.add(now);
    }
}
