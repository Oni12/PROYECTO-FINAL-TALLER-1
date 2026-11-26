package bo.edu.uajms.biblioteca.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

/**
 * Firma y valida los JWT con HMAC-SHA. El token lleva el login como sujeto y la
 * version de sesion; cambiar la version invalida los tokens emitidos antes.
 */
@Service
public class JwtService {
    private final SecretKey key;
    private final long expirationSeconds;

    public JwtService(@Value("${app.jwt.secret}") String secret,
                      @Value("${app.jwt.expiration-seconds}") long expirationSeconds) {
        if (secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalArgumentException("JWT_SECRET debe tener al menos 32 bytes");
        }
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationSeconds = expirationSeconds;
    }

    public String generateToken(String login) {
        return generateToken(login, 0);
    }

    public String generateToken(String login, int sessionVersion) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(login)
                .claim("session_version", sessionVersion)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(expirationSeconds)))
                .signWith(key)
                .compact();
    }

    public String extractLogin(String token) {
        return claims(token).getSubject();
    }

    public boolean isValid(String token, String login) {
        return isValid(token, login, 0);
    }

    public boolean isValid(String token, String login, int expectedSessionVersion) {
        Claims claims = claims(token);
        return login.equalsIgnoreCase(claims.getSubject())
                && claims.getExpiration().after(new Date())
                && sessionVersion(claims) == expectedSessionVersion;
    }

    private Claims claims(String token) {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }

    private int sessionVersion(Claims claims) {
        Object version = claims.get("session_version");
        return version instanceof Number number ? number.intValue() : 0;
    }
}
