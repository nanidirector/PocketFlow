USE pocketflow;

CREATE INDEX idx_premium_ranking

ON users (
    isPremium,
    totalExpense DESC,
    id ASC,
    name
);