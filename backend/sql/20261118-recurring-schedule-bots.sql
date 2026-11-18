CREATE TABLE IF NOT EXISTS bot_schedule (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  series_key CHAR(64) CHARACTER SET ascii NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  category ENUM('variety', 'etc') NOT NULL,
  broadcaster VARCHAR(200) NULL,
  description TEXT NULL,
  interval_weeks TINYINT UNSIGNED NOT NULL,
  next_date DATE NOT NULL,
  start_time TIME NULL,
  end_date DATE NULL,
  next_episode INT UNSIGNED NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
