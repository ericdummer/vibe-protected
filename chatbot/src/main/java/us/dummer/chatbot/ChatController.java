package us.dummer.chatbot;

import com.auth0.jwt.exceptions.JWTVerificationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;

import java.util.List;
import java.util.Map;

@RestController
public class ChatController {

    private static final Logger log = LoggerFactory.getLogger(ChatController.class);

    private final TokenValidator tokenValidator;
    private final BedrockService bedrockService;

    public ChatController(TokenValidator tokenValidator, BedrockService bedrockService) {
        this.tokenValidator = tokenValidator;
        this.bedrockService = bedrockService;
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<String>> stream(
            @RequestParam String token,
            @RequestParam String message,
            @RequestParam(required = false) String sessionId) {

        // Do NOT log the raw token value
        try {
            tokenValidator.validate(token);
        } catch (JWTVerificationException e) {
            log.warn("SSE token validation failed: {}", e.getMessage());
            return Flux.just(errorEvent(401, e.getMessage()));
        }

        BedrockService.BedrockStreamResult result = bedrockService.streamResponse(message, sessionId);

        Flux<ServerSentEvent<String>> sessionEvent = result.sessionId()
                .map(sid -> ServerSentEvent.<String>builder()
                        .event("session")
                        .data("{\"sessionId\":\"" + sid + "\"}")
                        .build())
                .flux();

        Flux<ServerSentEvent<String>> messageEvents = result.textChunks()
                .map(chunk -> ServerSentEvent.<String>builder()
                        .event("message")
                        .data(chunk)
                        .build());

        Flux<ServerSentEvent<String>> citationEvents = result.citations()
                .map(this::formatCitations)
                .map(json -> ServerSentEvent.<String>builder()
                        .event("citations")
                        .data(json)
                        .build());

        Flux<ServerSentEvent<String>> doneEvent = Flux.just(
                ServerSentEvent.<String>builder().event("done").data("").build()
        );

        return Flux.concat(sessionEvent, messageEvents, citationEvents, doneEvent);
    }

    private ServerSentEvent<String> errorEvent(int code, String detail) {
        return ServerSentEvent.<String>builder()
                .event("error")
                .data("{\"code\":" + code + ",\"detail\":\"" + detail + "\"}")
                .build();
    }

    private String formatCitations(List<BedrockService.Citation> citations) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < citations.size(); i++) {
            if (i > 0) sb.append(",");
            BedrockService.Citation c = citations.get(i);
            sb.append("{\"title\":\"").append(escape(c.title()))
              .append("\",\"sourceUri\":\"").append(escape(c.sourceUri()))
              .append("\"}");
        }
        sb.append("]");
        return sb.toString();
    }

    private String escape(String s) {
        return s == null ? "" : s.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
