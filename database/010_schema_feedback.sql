-- Migration 010: Feedback & CRM
-- Tables: feedback (customer feedback with AI sentiment analysis)

-- 1. feedback table
CREATE TABLE IF NOT EXISTS feedback (
    id              TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    orderId         TEXT REFERENCES orders(id) ON DELETE SET NULL,
    customerId      TEXT,
    customerName    VARCHAR(100) NOT NULL,
    customerPhone   VARCHAR(30),
    rating          INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment         TEXT,
    sentiment       VARCHAR(20) NOT NULL DEFAULT 'neutral',
    sentimentScore  NUMERIC(3,2) DEFAULT 0,
    category        VARCHAR(20) NOT NULL DEFAULT 'overall',
    isPublic        BOOLEAN NOT NULL DEFAULT 1,
    createdAt       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_feedback_order ON feedback(orderId);
CREATE INDEX IF NOT EXISTS idx_feedback_sentiment ON feedback(sentiment);
CREATE INDEX IF NOT EXISTS idx_feedback_rating ON feedback(rating);
CREATE INDEX IF NOT EXISTS idx_feedback_createdAt ON feedback(createdAt);
