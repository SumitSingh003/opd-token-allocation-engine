# OPD Token Allocation Engine

## Overview
A backend system to manage OPD token allocation for hospitals with  
priority-based scheduling, dynamic capacity, and real-world handling  
of delays, absences, and emergencies.

## Tech Stack
- Node.js  
- Express.js  
- PostgreSQL  
- REST APIs  

## API Design

### Create Token
POST /tokens

### Slot Status
GET /slots/:slotId/status

### Doctor Status Update
POST /doctor/status

## Data Schema
- doctors  
- slots (dynamic capacity)  
- tokens  
- doctor_availability  

## Prioritization Logic
Emergency > Paid > Follow-up > Online > Walk-in  

Lower numeric priority always overrides higher ones.

## Edge Cases Handled
- Slot full → priority-based preemption  
- Doctor delayed → dynamic capacity reduction  
- Doctor absent → patient reallocation  
- No available doctor → patient is waitlisted  

## Failure Handling
- Transactional database operations  
- Row-level locking for concurrency safety  
- No overbooking guaranteed  
- Safe rollback on failure  

## How to Run
1. Create the database using `sql/schema.sql`  
2. Insert sample data using `sql/seed.sql`  
3. Run `npm install`  
4. Run `npm run dev`  
