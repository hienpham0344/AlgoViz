package com.aisc.algoviz.config;

import com.github.benmanes.caffeine.cache.Caffeine;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;

import java.util.concurrent.TimeUnit;

/**
 * Cấu hình hệ thống Cache sử dụng Caffeine in-memory cache engine.
 * Cung cấp hiệu năng đọc cực cao (high read-throughput) với cơ chế tự động hết hạn (TTL)
 * và thu hồi bộ nhớ theo kích thước tối đa (LRU/W-TinyLFU eviction).
 */
@Slf4j
@Configuration
@EnableCaching(order = Ordered.LOWEST_PRECEDENCE - 1)
public class CacheConfig {

    public static final String PROBLEMS_LIST_CACHE = "problems_list";
    public static final String LEGACY_PROBLEM_DETAIL_CACHE = "legacy_problem_detail";
    public static final String PROBLEM_DETAIL_CACHE = "problem_detail";
    public static final String PROBLEM_DETAIL_SLUG_CACHE = "problem_detail_slug";

    @Value("${algoviz.cache.ttl-minutes:10}")
    private long defaultTtlMinutes;

    @Value("${algoviz.cache.catalog-ttl-minutes:60}")
    private long catalogTtlMinutes;

    @Value("${algoviz.cache.max-size:1000}")
    private long defaultMaxSize;

    @Bean
    public CacheManager cacheManager() {
        long effectiveDetailTtl = defaultTtlMinutes > 0 ? defaultTtlMinutes : 10L;
        long effectiveCatalogTtl = catalogTtlMinutes > 0 ? catalogTtlMinutes : effectiveDetailTtl;
        log.info("Initializing Caffeine CacheManager: detailTTL = {} min, catalogTTL = {} min, MaxSize = {}",
                effectiveDetailTtl, effectiveCatalogTtl, defaultMaxSize);

        CaffeineCacheManager cacheManager = new CaffeineCacheManager();
        cacheManager.setCaffeine(Caffeine.newBuilder()
                .expireAfterWrite(effectiveDetailTtl, TimeUnit.MINUTES)
                .maximumSize(defaultMaxSize)
                .recordStats());

        cacheManager.registerCustomCache(PROBLEMS_LIST_CACHE, Caffeine.newBuilder()
                .expireAfterWrite(effectiveCatalogTtl, TimeUnit.MINUTES)
                .maximumSize(defaultMaxSize)
                .recordStats()
                .build());
        for (String detailCache : new String[]{
                LEGACY_PROBLEM_DETAIL_CACHE,
                PROBLEM_DETAIL_CACHE,
                PROBLEM_DETAIL_SLUG_CACHE
        }) {
            cacheManager.registerCustomCache(detailCache, Caffeine.newBuilder()
                    .expireAfterWrite(effectiveDetailTtl, TimeUnit.MINUTES)
                    .maximumSize(defaultMaxSize)
                    .recordStats()
                    .build());
        }

        return cacheManager;
    }
}
