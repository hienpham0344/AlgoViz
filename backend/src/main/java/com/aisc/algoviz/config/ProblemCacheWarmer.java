package com.aisc.algoviz.config;

import com.aisc.algoviz.problem.service.LegacyProblemService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.util.concurrent.CompletableFuture;

/**
 * Warms the problem catalog cache asynchronously after startup so the first user request
 * does not block waiting on an initial cold database query.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "algoviz.cache.warmup-enabled", havingValue = "true", matchIfMissing = true)
public class ProblemCacheWarmer {

    private final LegacyProblemService legacyProblemService;

    @EventListener(ApplicationReadyEvent.class)
    public void warmUpCatalogCache() {
        CompletableFuture.runAsync(() -> {
            long startMs = System.currentTimeMillis();
            try {
                int count = legacyProblemService.getAllProblems(null, null).size();
                log.info("Problem catalog cache warmed ({} problems) in {} ms",
                        count, System.currentTimeMillis() - startMs);
            } catch (Exception ex) {
                log.warn("Problem catalog cache warm-up skipped after {} ms: {}",
                        System.currentTimeMillis() - startMs, ex.getMessage());
            }
        });
    }
}
