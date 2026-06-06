-- Create simplified schema for Faculty Attendance Management System
-- Paste this script into your Supabase SQL Editor (https://supabase.com/dashboard)

DROP TABLE IF EXISTS attendance CASCADE;
DROP TABLE IF EXISTS enrollments CASCADE;
DROP TABLE IF EXISTS courses CASCADE;
DROP TABLE IF EXISTS students CASCADE;

-- 1. STUDENTS TABLE (grouped by Normal and Elite Batches 1, 2, 3)
CREATE TABLE students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    roll_number VARCHAR(50) UNIQUE NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    date_of_birth DATE NOT NULL,
    gender VARCHAR(20) CHECK (gender IN ('Male', 'Female', 'Other')),
    batch_type VARCHAR(20) NOT NULL DEFAULT 'Normal' CHECK (batch_type IN ('Elite', 'Normal')),
    elite_batch VARCHAR(20) CHECK (elite_batch IN ('Batch 1', 'Batch 2', 'Batch 3')),
    enrollment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive', 'Graduated', 'Suspended')),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    
    -- Ensure Elite students have a batch, and Normal students do not
    CONSTRAINT check_elite_batch CHECK (
        (batch_type = 'Normal' AND elite_batch IS NULL) OR 
        (batch_type = 'Elite' AND elite_batch IS NOT NULL)
    )
);

-- 2. ATTENDANCE TABLE (Present, Absent, OD with Activity Remarks)
CREATE TABLE attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES students(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    status VARCHAR(20) NOT NULL CHECK (status IN ('Present', 'Absent', 'OD')),
    remarks VARCHAR(255), -- E.g. 'Placement Activity', 'Academic Activity', 'Sports', etc.
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(student_id, date)
);

-- Disable RLS for ease of client-side operations in this prototype
ALTER TABLE students DISABLE ROW LEVEL SECURITY;
ALTER TABLE attendance DISABLE ROW LEVEL SECURITY;

-- ==========================================
-- SEED SAMPLE STUDENT RECORDS & BATCHES
-- ==========================================

INSERT INTO students (id, roll_number, first_name, last_name, email, phone, date_of_birth, gender, batch_type, elite_batch, status) VALUES
-- Elite Batch 1
('s1a829de-fa1d-4eb3-8d02-23c8e4367e01', 'STU-2026-001', 'Aria', 'Vance', 'aria.vance@elite.edu', '+1 (555) 123-4567', '2006-04-12', 'Female', 'Elite', 'Batch 1', 'Active'),
('s2a829de-fa1d-4eb3-8d02-23c8e4367e02', 'STU-2026-002', 'Ethan', 'Hunt', 'ethan.hunt@elite.edu', '+1 (555) 234-5678', '2005-08-22', 'Male', 'Elite', 'Batch 1', 'Active'),
-- Elite Batch 2
('s3a829de-fa1d-4eb3-8d02-23c8e4367e03', 'STU-2026-003', 'Chloe', 'Zhao', 'chloe.zhao@elite.edu', '+1 (555) 345-6789', '2006-11-05', 'Female', 'Elite', 'Batch 2', 'Active'),
('s4a829de-fa1d-4eb3-8d02-23c8e4367e04', 'STU-2026-004', 'Marcus', 'Rashford', 'marcus.r@elite.edu', '+1 (555) 456-7890', '2004-10-31', 'Male', 'Elite', 'Batch 2', 'Active'),
-- Elite Batch 3
('s5a829de-fa1d-4eb3-8d02-23c8e4367e05', 'STU-2026-005', 'Sophia', 'Loren', 'sophia.l@elite.edu', '+1 (555) 567-8901', '2005-01-15', 'Female', 'Elite', 'Batch 3', 'Active'),
('s6a829de-fa1d-4eb3-8d02-23c8e4367e06', 'STU-2026-006', 'Leo', 'Messi', 'leo.messi@elite.edu', '+1 (555) 678-9012', '2006-06-24', 'Male', 'Elite', 'Batch 3', 'Active'),
-- Normal Batch
('s7a829de-fa1d-4eb3-8d02-23c8e4367e07', 'STU-2026-007', 'Zendaya', 'Coleman', 'zendaya@elite.edu', '+1 (555) 789-0123', '2005-09-01', 'Female', 'Normal', NULL, 'Active'),
('s8a829de-fa1d-4eb3-8d02-23c8e4367e08', 'STU-2026-008', 'Liam', 'Neeson', 'liam.neeson@elite.edu', '+1 (555) 890-1234', '2004-06-07', 'Male', 'Normal', NULL, 'Active'),
('s9a829de-fa1d-4eb3-8d02-23c8e4367e09', 'STU-2026-009', 'Emma', 'Watson', 'emma.watson@elite.edu', '+1 (555) 901-2345', '2005-04-15', 'Female', 'Normal', NULL, 'Suspended');

-- ==========================================
-- SEED SAMPLE ATTENDANCE RECORDS (Today / Yesterday)
-- ==========================================

-- Seed some logs for yesterday and today
INSERT INTO attendance (student_id, date, status, remarks) VALUES
('s1a829de-fa1d-4eb3-8d02-23c8e4367e01', CURRENT_DATE - INTERVAL '1 day', 'Present', NULL),
('s1a829de-fa1d-4eb3-8d02-23c8e4367e01', CURRENT_DATE, 'Present', NULL),
('s2a829de-fa1d-4eb3-8d02-23c8e4367e02', CURRENT_DATE, 'Absent', NULL),
('s3a829de-fa1d-4eb3-8d02-23c8e4367e03', CURRENT_DATE, 'OD', 'Placement Activity'),
('s4a829de-fa1d-4eb3-8d02-23c8e4367e04', CURRENT_DATE, 'OD', 'Academic Activity'),
('s5a829de-fa1d-4eb3-8d02-23c8e4367e05', CURRENT_DATE, 'Present', NULL),
('s6a829de-fa1d-4eb3-8d02-23c8e4367e06', CURRENT_DATE, 'Absent', NULL),
('s7a829de-fa1d-4eb3-8d02-23c8e4367e07', CURRENT_DATE, 'Present', NULL),
('s8a829de-fa1d-4eb3-8d02-23c8e4367e08', CURRENT_DATE, 'Present', NULL);
