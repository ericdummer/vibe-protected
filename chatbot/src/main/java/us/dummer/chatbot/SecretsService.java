package us.dummer.chatbot;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.secretsmanager.SecretsManagerClient;
import software.amazon.awssdk.services.secretsmanager.model.GetSecretValueRequest;

import java.util.Base64;

@Service
public class SecretsService {

    private static final Logger log = LoggerFactory.getLogger(SecretsService.class);

    // Fixed 256-bit test key used in mock/local mode only — not a real secret.
    private static final byte[] MOCK_KEY = Base64.getDecoder().decode(
            "dGVzdC1zaWduaW5nLWtleS0zMi1ieXRlcy1wYWRkZWQhIQ=="
    );

    @Value("${chat.signingKeySecretArn}")
    private String signingKeySecretArn;

    @Value("${chat.mockBedrock:false}")
    private boolean mockBedrock;

    private byte[] signingKeyBytes;

    @PostConstruct
    public void loadSigningKey() {
        if (mockBedrock) {
            signingKeyBytes = MOCK_KEY;
            log.info("Mock mode: using built-in test signing key");
            return;
        }
        try {
            SecretsManagerClient client = SecretsManagerClient.builder()
                    .region(Region.US_WEST_2)
                    .build();
            String secretJson = client.getSecretValue(
                    GetSecretValueRequest.builder().secretId(signingKeySecretArn).build()
            ).secretString();
            JsonNode node = new ObjectMapper().readTree(secretJson);
            signingKeyBytes = Base64.getDecoder().decode(node.get("value").asText());
            log.info("Signing key loaded from Secrets Manager");
        } catch (Exception e) {
            log.error("Failed to load signing key from Secrets Manager: {}", e.getMessage(), e);
            throw new IllegalStateException("Cannot start without signing key", e);
        }
    }

    public byte[] getSigningKeyBytes() {
        return signingKeyBytes;
    }
}
