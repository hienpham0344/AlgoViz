package com.aisc.algoviz.problem.service;

import com.aisc.algoviz.common.dto.PageResponse;
import com.aisc.algoviz.common.exception.AppException;
import com.aisc.algoviz.problem.dto.ProblemDetailDto;
import com.aisc.algoviz.problem.dto.ProblemDto;
import com.aisc.algoviz.problem.entity.LegacyProblem;
import com.aisc.algoviz.problem.exception.ProblemErrorCode;
import com.aisc.algoviz.problem.mapper.ProblemMapper;
import com.aisc.algoviz.problem.repository.LegacyProblemRepository;
import com.aisc.algoviz.problem.repository.SolutionRepository;
import com.aisc.algoviz.submission.entity.TestCase;
import com.aisc.algoviz.submission.repository.ProblemSubmissionStats;
import com.aisc.algoviz.submission.repository.SubmissionRepository;
import com.aisc.algoviz.submission.repository.TestCaseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class LegacyProblemService {

    private final LegacyProblemRepository legacyProblemRepository;
    private final SubmissionRepository submissionRepository;
    private final TestCaseRepository testCaseRepository;
    private final SolutionRepository solutionRepository;
    private final ProblemMapper problemMapper;

    @Transactional(readOnly = true)
    @org.springframework.cache.annotation.Cacheable(
            value = com.aisc.algoviz.config.CacheConfig.PROBLEMS_LIST_CACHE,
            key = "{#difficulty == null || #difficulty.isBlank() ? null : #difficulty.trim().toLowerCase(T(java.util.Locale).ROOT), "
                    + "#category == null || #category.isBlank() ? null : #category.trim().toLowerCase(T(java.util.Locale).ROOT)}",
            sync = true
    )
    public List<ProblemDto> getAllProblems(String difficulty, String category) {
        String normalizedDifficulty = normalizeFilter(difficulty);
        String normalizedCategory = normalizeFilter(category);

        List<LegacyProblemRepository.ProblemSummaryProjection> summaries;
        if (normalizedDifficulty != null && normalizedCategory != null) {
            summaries = legacyProblemRepository.findProblemSummariesByDifficultyAndCategory(normalizedDifficulty, normalizedCategory);
        } else if (normalizedDifficulty != null) {
            summaries = legacyProblemRepository.findProblemSummariesByDifficulty(normalizedDifficulty);
        } else if (normalizedCategory != null) {
            summaries = legacyProblemRepository.findProblemSummariesByCategory(normalizedCategory);
        } else {
            summaries = legacyProblemRepository.findAllProblemSummaries();
        }

        Map<Long, ProblemSubmissionStats> statsMap = loadSubmissionStatsMap();
        return summaries.stream()
                .map(p -> mapSummaryToDto(p, statsMap.get(p.getId())))
                .collect(Collectors.toList());
    }

    private String normalizeFilter(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    @Transactional(readOnly = true)
    public PageResponse<ProblemDto> getProblemsPaged(String difficulty, String category, String search, Pageable pageable) {
        org.springframework.data.jpa.domain.Specification<LegacyProblem> spec = (root, query, cb) -> {
            java.util.List<jakarta.persistence.criteria.Predicate> predicates = new java.util.ArrayList<>();
            if (difficulty != null && !difficulty.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("difficulty")), difficulty.trim().toLowerCase()));
            }
            if (category != null && !category.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("category")), category.trim().toLowerCase()));
            }
            if (search != null && !search.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("title")), "%" + search.trim().toLowerCase() + "%"));
            }
            return cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };

        Page<LegacyProblem> page = legacyProblemRepository.findAll(spec, pageable);
        Map<Long, ProblemSubmissionStats> statsMap = loadSubmissionStatsMap();
        Page<ProblemDto> dtoPage = page.map(p -> mapToDto(p, statsMap.get(p.getId())));
        return PageResponse.from(dtoPage);
    }

    @Transactional(readOnly = true)
    @org.springframework.cache.annotation.Cacheable(value = com.aisc.algoviz.config.CacheConfig.LEGACY_PROBLEM_DETAIL_CACHE, key = "#id")
    public ProblemDetailDto getProblemById(Long id) {
        LegacyProblem problem = legacyProblemRepository.findByLeetcodeId(id.intValue())
                .or(() -> legacyProblemRepository.findById(id))
                .orElseThrow(() -> new AppException(ProblemErrorCode.PROBLEM_NOT_FOUND));
        return mapToDetailDto(problem);
    }

    private Map<Long, ProblemSubmissionStats> loadSubmissionStatsMap() {
        try {
            List<ProblemSubmissionStats> statsList = submissionRepository.findSubmissionStatsGroupedByProblem();
            if (statsList == null || statsList.isEmpty()) {
                return Collections.emptyMap();
            }
            return statsList.stream()
                    .filter(s -> s.getProblemId() != null)
                    .collect(Collectors.toMap(ProblemSubmissionStats::getProblemId, s -> s, (existing, replacement) -> existing));
        } catch (Exception ex) {
            return Collections.emptyMap();
        }
    }

    private ProblemDto mapSummaryToDto(LegacyProblemRepository.ProblemSummaryProjection problem, ProblemSubmissionStats stats) {
        return buildProblemDto(
                problem.getId(),
                problem.getLeetcodeId(),
                problem.getTitle(),
                problem.getCategory(),
                problem.getDifficulty(),
                problem.getShortDescription(),
                stats
        );
    }

    private ProblemDto mapToDto(LegacyProblem problem, ProblemSubmissionStats stats) {
        return buildProblemDto(
                problem.getId(),
                problem.getLeetcodeId(),
                problem.getTitle(),
                problem.getCategory(),
                problem.getDifficulty(),
                problem.getDescription(),
                stats
        );
    }

    private ProblemDto buildProblemDto(
            Long internalId,
            Integer leetcodeId,
            String title,
            String category,
            String difficulty,
            String rawDescription,
            ProblemSubmissionStats stats
    ) {
        String shortDesc = rawDescription != null && rawDescription.length() > 100
                ? rawDescription.substring(0, 100) + "..."
                : rawDescription;

        Double acceptance;
        if (stats != null && stats.getTotalCount() != null && stats.getTotalCount() > 0) {
            long totalSubs = stats.getTotalCount();
            long acceptedSubs = stats.getAcceptedCount() != null ? stats.getAcceptedCount() : 0L;
            acceptance = Math.round((acceptedSubs * 1000.0) / totalSubs) / 10.0;
        } else {
            acceptance = null;
        }

        return ProblemDto.builder()
                .id(leetcodeId != null ? leetcodeId.longValue() : internalId)
                .leetcodeId(leetcodeId)
                .title(title)
                .category(category)
                .difficulty(difficulty)
                .shortDescription(shortDesc)
                .acceptanceRate(acceptance)
                .build();
    }

    private ProblemDetailDto mapToDetailDto(LegacyProblem problem) {
        List<TestCase> sampleCases = testCaseRepository.findByProblemIdAndIsSampleTrue(problem.getId());
        List<ProblemDetailDto.SampleTestCaseDto> sampleTestCases = sampleCases.stream()
                .map(tc -> new ProblemDetailDto.SampleTestCaseDto(tc.getInput(), tc.getExpectedOutput()))
                .collect(Collectors.toList());

        return ProblemDetailDto.builder()
                .id(problem.getLeetcodeId() != null ? problem.getLeetcodeId().longValue() : problem.getId())
                .leetcodeId(problem.getLeetcodeId())
                .title(problem.getTitle())
                .category(problem.getCategory())
                .difficulty(problem.getDifficulty())
                .description(problem.getDescription())
                .inputFormat(problem.getInputFormat())
                .outputFormat(problem.getOutputFormat())
                .constraints(problem.getConstraints())
                .sampleInput(problem.getSampleInput())
                .sampleOutput(problem.getSampleOutput())
                .starterCodePython(problem.getStarterCodePython())
                .starterCodeCpp(problem.getStarterCodeCpp())
                .starterCodeJava(problem.getStarterCodeJava())
                .starterCodeJs(problem.getStarterCodeJs())
                .sampleTestCases(sampleTestCases)
                .solutions(solutionRepository.findByProblemId(problem.getId()).stream()
                        .map(problemMapper::toSolutionResponseDto).toList())
                .build();
    }
}
