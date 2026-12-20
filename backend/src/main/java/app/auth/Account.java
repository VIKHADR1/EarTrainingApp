package app.auth;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name="users")
public class Account {
    @Id public UUID id;
    public String email;
    public String name;
    public String passwordHash;
    public int authVersion;
    public String settings;
    public String resetHash;
    public Instant resetUntil;
    public Instant termsAcceptedAt;
    public String termsVersion;
    public String privacyNoticeVersion;
}
