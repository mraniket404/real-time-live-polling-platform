import { ApiProperty } from '@nestjs/swagger';

const POLL_TYPES = ['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'RATING', 'SHORT_TEXT'];

const POLL_STATUSES = ['DRAFT', 'OPEN', 'CLOSED'];

const SESSION_STATUSES = ['DRAFT', 'LIVE', 'ENDED'];

// ======================================================
// COMMON PAGINATION
// ======================================================

export class PaginationMetaDto {
  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 10 })
  limit!: number;

  @ApiProperty({ example: 25 })
  total!: number;

  @ApiProperty({ example: 3 })
  totalPages!: number;
}

// ======================================================
// OPTION RESULTS
// ======================================================

export class OptionResultDto {
  @ApiProperty({ format: 'uuid' })
  optionId!: string;

  @ApiProperty({ example: 'React.js' })
  text!: string;

  @ApiProperty({ example: 1 })
  position!: number;

  @ApiProperty({ example: 15 })
  votes!: number;

  @ApiProperty({ example: 75 })
  percentage!: number;
}

// ======================================================
// RATING DISTRIBUTION
// ======================================================

export class RatingDistributionDto {
  @ApiProperty({ example: 5 })
  rating!: number;

  @ApiProperty({ example: 10 })
  count!: number;

  @ApiProperty({ example: 50 })
  percentage!: number;
}

export class RatingResultDto {
  @ApiProperty({ example: 1 })
  min!: number;

  @ApiProperty({ example: 5 })
  max!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 4.5,
  })
  average!: number | null;

  @ApiProperty({
    type: [RatingDistributionDto],
  })
  distribution!: RatingDistributionDto[];
}

// ======================================================
// POLL RESULTS RESPONSE
// ======================================================

export class PollResultsResponseDto {
  @ApiProperty({ format: 'uuid' })
  pollId!: string;

  @ApiProperty({ format: 'uuid' })
  sessionId!: string;

  @ApiProperty({
    example: 'Which framework do you prefer?',
  })
  question!: string;

  @ApiProperty({ enum: POLL_TYPES })
  type!: string;

  @ApiProperty({ enum: POLL_STATUSES })
  status!: string;

  @ApiProperty({ example: false })
  isQuiz!: boolean;

  @ApiProperty({ example: 20 })
  totalResponses!: number;

  @ApiProperty({ example: 25 })
  totalParticipants!: number;

  @ApiProperty({ example: 80 })
  participationRate!: number;

  @ApiProperty({
    type: [OptionResultDto],
    nullable: true,
  })
  options!: OptionResultDto[] | null;

  @ApiProperty({
    type: RatingResultDto,
    nullable: true,
  })
  rating!: RatingResultDto | null;

  @ApiProperty({ format: 'date-time' })
  generatedAt!: string;
}

// ======================================================
// RESPONSE TIME STATISTICS
// ======================================================

export class ResponseTimeStatisticsDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    example: 1200,
  })
  minimumMs!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 8000,
  })
  maximumMs!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 4500.5,
  })
  averageMs!: number | null;
}

// ======================================================
// POLL QUIZ STATISTICS
// ======================================================

export class QuizStatisticsDto {
  @ApiProperty({ example: 10 })
  maximumPoints!: number;

  @ApiProperty({ example: 15 })
  correctResponses!: number;

  @ApiProperty({ example: 5 })
  incorrectResponses!: number;

  @ApiProperty({ example: 75 })
  accuracyRate!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 7.5,
  })
  averageScore!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 0,
  })
  minimumScore!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 10,
  })
  maximumScore!: number | null;

  @ApiProperty({ example: 150 })
  totalScore!: number;
}

// ======================================================
// SHORT TEXT STATISTICS
// ======================================================

export class ShortTextStatisticsDto {
  @ApiProperty({ example: 20 })
  totalAnswers!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 5,
  })
  minimumLength!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 100,
  })
  maximumLength!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 35.5,
  })
  averageLength!: number | null;
}

// ======================================================
// POLL ANALYTICS RESPONSE
// ======================================================

export class PollAnalyticsResponseDto extends PollResultsResponseDto {
  @ApiProperty({ example: 5 })
  unansweredParticipants!: number;

  @ApiProperty({
    type: ResponseTimeStatisticsDto,
  })
  responseTime!: ResponseTimeStatisticsDto;

  @ApiProperty({
    type: QuizStatisticsDto,
    nullable: true,
  })
  quiz!: QuizStatisticsDto | null;

  @ApiProperty({
    type: ShortTextStatisticsDto,
    nullable: true,
  })
  shortText!: ShortTextStatisticsDto | null;
}

// ======================================================
// LEADERBOARD ENTRY
// ======================================================

export class LeaderboardEntryDto {
  @ApiProperty({ example: 1 })
  rank!: number;

  @ApiProperty({ format: 'uuid' })
  participantId!: string;

  @ApiProperty({ example: 'Participant A' })
  participantName!: string;

  @ApiProperty({ example: 50 })
  totalScore!: number;

  @ApiProperty({ example: 5 })
  attemptedQuestions!: number;

  @ApiProperty({ example: 5 })
  correctAnswers!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 4200.5,
  })
  averageResponseTimeMs!: number | null;
}

// ======================================================
// LEADERBOARD RESPONSE
// ======================================================

export class LeaderboardResponseDto {
  @ApiProperty({ format: 'uuid' })
  sessionId!: string;

  @ApiProperty({
    example: 'JavaScript Workshop',
  })
  sessionTitle!: string;

  @ApiProperty({
    enum: SESSION_STATUSES,
  })
  sessionStatus!: string;

  @ApiProperty({ example: 25 })
  totalParticipants!: number;

  @ApiProperty({ example: 5 })
  totalQuizPolls!: number;

  @ApiProperty({ example: 50 })
  maximumScore!: number;

  @ApiProperty({
    type: [LeaderboardEntryDto],
  })
  data!: LeaderboardEntryDto[];

  @ApiProperty({
    type: PaginationMetaDto,
  })
  meta!: PaginationMetaDto;

  @ApiProperty({ format: 'date-time' })
  generatedAt!: string;
}

// ======================================================
// SESSION ANALYTICS FILTERS
// ======================================================

export class SessionAnalyticsFiltersDto {
  @ApiProperty({
    enum: POLL_TYPES,
    nullable: true,
  })
  pollType!: string | null;

  @ApiProperty({
    enum: POLL_STATUSES,
    nullable: true,
  })
  pollStatus!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
  })
  from!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
  })
  to!: string | null;
}

// ======================================================
// SESSION ANALYTICS SUMMARY
// ======================================================

export class SessionAnalyticsSummaryDto {
  @ApiProperty({ example: 25 })
  totalParticipants!: number;

  @ApiProperty({ example: 20 })
  activeParticipants!: number;

  @ApiProperty({ example: 5 })
  inactiveParticipants!: number;

  @ApiProperty({ example: 10 })
  totalPolls!: number;

  @ApiProperty({ example: 200 })
  totalResponses!: number;

  @ApiProperty({ example: 250 })
  eligibleResponseOpportunities!: number;

  @ApiProperty({ example: 80 })
  overallParticipationRate!: number;
}

// ======================================================
// POLL TYPE DISTRIBUTION
// ======================================================

export class PollTypeDistributionDto {
  @ApiProperty({ example: 5 })
  singleChoice!: number;

  @ApiProperty({ example: 2 })
  multipleChoice!: number;

  @ApiProperty({ example: 2 })
  rating!: number;

  @ApiProperty({ example: 1 })
  shortText!: number;
}

// ======================================================
// POLL STATUS DISTRIBUTION
// ======================================================

export class PollStatusDistributionDto {
  @ApiProperty({ example: 2 })
  draft!: number;

  @ApiProperty({ example: 1 })
  open!: number;

  @ApiProperty({ example: 7 })
  closed!: number;
}

// ======================================================
// SESSION QUIZ STATISTICS
// ======================================================

export class SessionQuizStatisticsDto {
  @ApiProperty({ example: 5 })
  totalQuizPolls!: number;

  @ApiProperty({ example: 100 })
  totalQuizResponses!: number;

  @ApiProperty({ example: 75 })
  correctResponses!: number;

  @ApiProperty({ example: 25 })
  incorrectResponses!: number;

  @ApiProperty({ example: 75 })
  accuracyRate!: number;

  @ApiProperty({ example: 50 })
  maximumPossibleScore!: number;

  @ApiProperty({ example: 750 })
  totalAwardedScore!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 7.5,
  })
  averageScorePerResponse!: number | null;
}

// ======================================================
// POLL-WISE SESSION ANALYTICS
// ======================================================

export class SessionPollAnalyticsDto {
  @ApiProperty({ format: 'uuid' })
  pollId!: string;

  @ApiProperty({
    example: 'What is REST API?',
  })
  question!: string;

  @ApiProperty({ enum: POLL_TYPES })
  type!: string;

  @ApiProperty({ enum: POLL_STATUSES })
  status!: string;

  @ApiProperty({ example: 1 })
  position!: number;

  @ApiProperty({ example: true })
  isQuiz!: boolean;

  @ApiProperty({ example: 20 })
  totalResponses!: number;

  @ApiProperty({ example: 25 })
  totalParticipants!: number;

  @ApiProperty({ example: 5 })
  unansweredParticipants!: number;

  @ApiProperty({ example: 80 })
  participationRate!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 4500,
  })
  averageResponseTimeMs!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 75,
  })
  quizAccuracyRate!: number | null;
}

// ======================================================
// COMPLETE SESSION ANALYTICS RESPONSE
// ======================================================

export class SessionAnalyticsResponseDto {
  @ApiProperty({ format: 'uuid' })
  sessionId!: string;

  @ApiProperty({
    example: 'JavaScript Workshop',
  })
  sessionTitle!: string;

  @ApiProperty({
    enum: SESSION_STATUSES,
  })
  sessionStatus!: string;

  @ApiProperty({
    type: SessionAnalyticsFiltersDto,
  })
  filters!: SessionAnalyticsFiltersDto;

  @ApiProperty({
    type: SessionAnalyticsSummaryDto,
  })
  summary!: SessionAnalyticsSummaryDto;

  @ApiProperty({
    type: PollTypeDistributionDto,
  })
  pollTypeDistribution!: PollTypeDistributionDto;

  @ApiProperty({
    type: PollStatusDistributionDto,
  })
  pollStatusDistribution!: PollStatusDistributionDto;

  @ApiProperty({
    type: ResponseTimeStatisticsDto,
  })
  responseTime!: ResponseTimeStatisticsDto;

  @ApiProperty({
    type: SessionQuizStatisticsDto,
  })
  quiz!: SessionQuizStatisticsDto;

  @ApiProperty({
    type: [LeaderboardEntryDto],
  })
  topScorers!: LeaderboardEntryDto[];

  @ApiProperty({
    type: [SessionPollAnalyticsDto],
  })
  polls!: SessionPollAnalyticsDto[];

  @ApiProperty({
    type: PaginationMetaDto,
  })
  meta!: PaginationMetaDto;

  @ApiProperty({ format: 'date-time' })
  generatedAt!: string;
}
