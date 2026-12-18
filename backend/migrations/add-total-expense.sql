USE pocketflow;


ALTER TABLE users
ADD COLUMN totalExpense DECIMAL(22, 2)
NOT NULL DEFAULT 0.00;



SET @old_safe_updates = @@SQL_SAFE_UPDATES;

SET SQL_SAFE_UPDATES = 0;



UPDATE users AS u

LEFT JOIN (

    SELECT
        userId,
        SUM(amount) AS total

    FROM expenses

    GROUP BY userId

) AS e

ON e.userId = u.id

SET u.totalExpense = COALESCE(e.total, 0.00);


SET SQL_SAFE_UPDATES = @old_safe_updates;

CREATE INDEX idx_users_leaderboard

ON users (
    totalExpense DESC,
    id ASC
);