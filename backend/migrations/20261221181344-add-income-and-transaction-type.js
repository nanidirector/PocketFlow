module.exports = {
  async up(q, S) {
    if (!(await q.describeTable("expenses")).type) {
      await q.addColumn("expenses", "type", {
        type: S.ENUM("expense", "income"),
        allowNull: false,
        defaultValue: "expense"
      });
    }

    if (!(await q.describeTable("users")).totalIncome) {
      await q.addColumn("users", "totalIncome", {
        type: S.DECIMAL(22, 2),
        allowNull: false,
        defaultValue: "0.00"
      });
    }

    await q.sequelize.transaction(async transaction => {
      const run = sql =>
        q.sequelize.query(sql, { transaction });

      await run(`
        UPDATE expenses
        SET type = 'income'
        WHERE category IN ('Salary', 'Income')
      `);

      await run(`
        UPDATE users u
        LEFT JOIN (
          SELECT
            userId,
            SUM(
              IF(type = 'income', amount, 0)
            ) AS earned,
            SUM(
              IF(type = 'expense', amount, 0)
            ) AS spent
          FROM expenses
          GROUP BY userId
        ) t ON t.userId = u.id
        SET
          u.totalIncome = COALESCE(t.earned, 0),
          u.totalExpense = COALESCE(t.spent, 0)
      `);
    });
  },

  async down(q) {
    await q.sequelize.query(`
      UPDATE users
      SET totalExpense = totalExpense + totalIncome
    `);

    await q.removeColumn("users", "totalIncome");

    await q.removeColumn("expenses", "type");
  }
};