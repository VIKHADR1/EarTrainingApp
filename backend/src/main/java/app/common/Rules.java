package app.common;

import java.util.Map;

public record Rules(int gateAnswers, int gateDays, double gateAccuracy, int fastMs, int slowMs,
    double decay, double base, double speed, double weakness, double dueWeight, double confusionWeight,
    double novelty, double retention, double introduce, double repair, int repairMinimum, int contrasts,
    int lag, int window, double stepUp, double stepDown, double mastery, int masteryCount,
    int masteryDays, int deadline, int deadlineStep, int minimumDeadline, Map<String,Integer> levels) {}
