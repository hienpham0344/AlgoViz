package com.aisc.algoviz.config;

import com.aisc.algoviz.problem.service.LegacyProblemService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Warms the problem catalog cache asynchronously after startup so the first user request
 * does not block waiting on an initial cold database query.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "algoviz.cache.warmup-enabled", havingValue = "true", matchIfMissing = true)
public class ProblemCacheWarmer implements DisposableBean {

    private final LegacyProblemService legacyProblemService;
    private final ExecutorService executor = Executors.newSingleThreadExecutor(runnable -> {
        Thread thread = new Thread(runnable, "problem-cache-warmer");
        thread.setDaemon(true);
        return thread;
    });

    @EventListener(ApplicationReadyEvent.class)
    public void warmUpCatalogCache() {
        if (executor.isShutdown()) {
            return;
        }
        executor.execute(() -> {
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

    @Override
    public void destroy() {
        executor.shutdownNow();
    }
}
