package us.dummer.chatbot;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.publisher.Sinks;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.bedrockagentruntime.BedrockAgentRuntimeAsyncClient;
import software.amazon.awssdk.services.bedrockagentruntime.model.KnowledgeBaseRetrieveAndGenerateConfiguration;
import software.amazon.awssdk.services.bedrockagentruntime.model.RetrieveAndGenerateConfiguration;
import software.amazon.awssdk.services.bedrockagentruntime.model.RetrieveAndGenerateInput;
import software.amazon.awssdk.services.bedrockagentruntime.model.RetrieveAndGenerateSessionConfiguration;
import software.amazon.awssdk.services.bedrockagentruntime.model.RetrieveAndGenerateType;

import java.util.List;

@Service
public class BedrockService {

    private static final Logger log = LoggerFactory.getLogger(BedrockService.class);

    private static final String KB_MISS_MESSAGE =
            "I don't have documentation on that topic yet. Try rephrasing your question.";

    @Value("${bedrock.knowledgeBaseId}")
    private String knowledgeBaseId;

    @Value("${bedrock.modelId}")
    private String modelId;

    @Value("${bedrock.region:us-west-2}")
    private String bedrockRegion;

    @Value("${chat.mockBedrock:false}")
    private boolean mockBedrock;

    public record Citation(String title, String sourceUri) {}

    public record BedrockStreamResult(
            Mono<String> sessionId,
            Flux<String> textChunks,
            Flux<List<Citation>> citations
    ) {}

    public BedrockStreamResult streamResponse(String message, String existingSessionId) {
        if (mockBedrock) {
            return mockResult();
        }
        return realStreamResult(message, existingSessionId);
    }

    private BedrockStreamResult mockResult() {
        String[] words = {"Hello! ", "I'm ", "the ", "chatbot. ", "How ", "can ", "I ", "help?"};
        return new BedrockStreamResult(
                Mono.just("mock-session-id"),
                Flux.fromArray(words),
                Flux.empty()
        );
    }

    private BedrockStreamResult realStreamResult(String message, String existingSessionId) {
        BedrockAgentRuntimeAsyncClient client = BedrockAgentRuntimeAsyncClient.builder()
                .region(Region.of(bedrockRegion))
                .build();

        var kbConfig = KnowledgeBaseRetrieveAndGenerateConfiguration.builder()
                .knowledgeBaseId(knowledgeBaseId)
                .modelArn(modelId)
                .build();

        var ragConfig = RetrieveAndGenerateConfiguration.builder()
                .type(RetrieveAndGenerateType.KNOWLEDGE_BASE)
                .knowledgeBaseConfiguration(kbConfig)
                .build();

        var inputBuilder = RetrieveAndGenerateInput.builder().text(message);
        var requestBuilder = software.amazon.awssdk.services.bedrockagentruntime.model
                .RetrieveAndGenerateRequest.builder()
                .input(inputBuilder.build())
                .retrieveAndGenerateConfiguration(ragConfig);

        if (existingSessionId != null && !existingSessionId.isBlank()) {
            requestBuilder.sessionConfiguration(
                    RetrieveAndGenerateSessionConfiguration.builder()
                            .build()
            );
            requestBuilder.sessionId(existingSessionId);
        }

        Sinks.One<String> sessionSink = Sinks.one();
        Sinks.Many<String> textSink = Sinks.many().unicast().onBackpressureBuffer();
        Sinks.Many<List<Citation>> citationSink = Sinks.many().unicast().onBackpressureBuffer();

        // Use synchronous API as a fallback since streaming API surface varies across SDK versions.
        // Emit the full response as a single chunk rather than streaming token by token.
        client.retrieveAndGenerate(requestBuilder.build())
                .whenComplete((response, ex) -> {
                    if (ex != null) {
                        log.error("Bedrock RetrieveAndGenerate failed: {}", ex.getMessage(), ex);
                        textSink.tryEmitNext(KB_MISS_MESSAGE);
                        textSink.tryEmitComplete();
                        citationSink.tryEmitComplete();
                        sessionSink.tryEmitEmpty();
                        return;
                    }

                    String sessionId = response.sessionId();
                    sessionSink.tryEmitValue(sessionId != null ? sessionId : "");

                    String outputText = response.output() != null ? response.output().text() : "";
                    if (outputText == null || outputText.isBlank()) {
                        outputText = KB_MISS_MESSAGE;
                    }
                    textSink.tryEmitNext(outputText);
                    textSink.tryEmitComplete();

                    List<Citation> citations = List.of();
                    if (response.citations() != null) {
                        citations = response.citations().stream()
                                .flatMap(c -> c.retrievedReferences().stream())
                                .map(ref -> new Citation(
                                        ref.metadata() != null
                                                ? String.valueOf(ref.metadata().getOrDefault("x-amz-bedrock-kb-source-uri", ""))
                                                : "",
                                        ref.location() != null && ref.location().s3Location() != null
                                                ? ref.location().s3Location().uri()
                                                : ""
                                ))
                                .toList();
                    }
                    if (!citations.isEmpty()) {
                        citationSink.tryEmitNext(citations);
                    }
                    citationSink.tryEmitComplete();
                });

        return new BedrockStreamResult(sessionSink.asMono(), textSink.asFlux(), citationSink.asFlux());
    }
}
