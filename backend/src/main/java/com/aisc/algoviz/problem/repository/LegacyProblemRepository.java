package com.aisc.algoviz.problem.repository;

import com.aisc.algoviz.problem.entity.LegacyProblem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LegacyProblemRepository extends JpaRepository<LegacyProblem, Long>, JpaSpecificationExecutor<LegacyProblem> {
    interface ProblemSummaryProjection {
        Long getId();
        Integer getLeetcodeId();
        String getTitle();
        String getCategory();
        String getDifficulty();
        String getShortDescription();
    }

    String SUMMARY_SELECT = """
            SELECT p.id AS id,
                   p.leetcodeId AS leetcodeId,
                   p.title AS title,
                   p.category AS category,
                   p.difficulty AS difficulty,
                   SUBSTRING(p.description, 1, 105) AS shortDescription
            FROM LegacyProblem p
            """;

    String SUMMARY_ORDER = " ORDER BY p.id ASC";

    @Query(SUMMARY_SELECT + SUMMARY_ORDER)
    List<ProblemSummaryProjection> findAllProblemSummaries();

    @Query(SUMMARY_SELECT + " WHERE LOWER(p.difficulty) = LOWER(:difficulty)" + SUMMARY_ORDER)
    List<ProblemSummaryProjection> findProblemSummariesByDifficulty(@Param("difficulty") String difficulty);

    @Query(SUMMARY_SELECT + " WHERE LOWER(p.category) = LOWER(:category)" + SUMMARY_ORDER)
    List<ProblemSummaryProjection> findProblemSummariesByCategory(@Param("category") String category);

    @Query(SUMMARY_SELECT + " WHERE LOWER(p.difficulty) = LOWER(:difficulty) AND LOWER(p.category) = LOWER(:category)" + SUMMARY_ORDER)
    List<ProblemSummaryProjection> findProblemSummariesByDifficultyAndCategory(
            @Param("difficulty") String difficulty,
            @Param("category") String category);

    List<LegacyProblem> findByDifficulty(String difficulty);
    List<LegacyProblem> findByCategory(String category);
    List<LegacyProblem> findByDifficultyAndCategory(String difficulty, String category);

    Page<LegacyProblem> findByDifficulty(String difficulty, Pageable pageable);
    Page<LegacyProblem> findByCategory(String category, Pageable pageable);
    Page<LegacyProblem> findByDifficultyAndCategory(String difficulty, String category, Pageable pageable);

    java.util.Optional<LegacyProblem> findByLeetcodeId(Integer leetcodeId);
    java.util.Optional<LegacyProblem> findByTitle(String title);
}
