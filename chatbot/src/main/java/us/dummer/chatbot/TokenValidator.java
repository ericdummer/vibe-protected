package us.dummer.chatbot;

import com.auth0.jwt.JWT;
import com.auth0.jwt.JWTVerifier;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.exceptions.JWTVerificationException;
import com.auth0.jwt.interfaces.DecodedJWT;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Validates HS256 SSE tokens and enforces single-use nonce semantics.
 *
 * IMPORTANT: the nonce store is JVM-local. Do NOT scale desiredCount > 1
 * until ElastiCache nonce store is implemented (v1.1). Doing so silently
 * breaks single-use token enforcement across task instances.
 */
@Service
public class TokenValidator {

    private static final Logger log = LoggerFactory.getLogger(TokenValidator.class);
    private static final int MAX_NONCE_ENTRIES = 50_000;

    private final SecretsService secretsService;
    // jti → expiry epoch second; entries expire naturally via scheduled sweep
    private final ConcurrentHashMap<String, Long> nonceStore = new ConcurrentHashMap<>();

    public TokenValidator(SecretsService secretsService) {
        this.secretsService = secretsService;
    }

    public DecodedJWT validate(String token) throws JWTVerificationException {
        Algorithm algorithm = Algorithm.HMAC256(secretsService.getSigningKeyBytes());
        JWTVerifier verifier = JWT.require(algorithm).build();
        DecodedJWT decoded = verifier.verify(token);

        String jti = decoded.getId();
        if (jti == null || jti.isBlank()) {
            throw new JWTVerificationException("Token missing jti claim");
        }

        long expiry = decoded.getExpiresAtAsInstant().getEpochSecond();
        // putIfAbsent returns null if the key was absent (first use) — accept.
        // If it returns a previous value, the nonce was already consumed — reject.
        if (nonceStore.putIfAbsent(jti, expiry) != null) {
            throw new JWTVerificationException("Token nonce already consumed");
        }

        if (nonceStore.size() > MAX_NONCE_ENTRIES) {
            sweepExpiredNonces();
        }

        return decoded;
    }

    // Removes expired nonces every 310 seconds (slightly past max TTL of 300s).
    @Scheduled(fixedDelay = 310_000)
    void sweepExpiredNonces() {
        long now = Instant.now().getEpochSecond();
        int removed = 0;
        for (var entry : nonceStore.entrySet()) {
            if (entry.getValue() < now) {
                nonceStore.remove(entry.getKey());
                removed++;
            }
        }
        if (removed > 0) {
            log.debug("Swept {} expired nonces from store", removed);
        }
    }
}
