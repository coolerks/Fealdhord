-- +goose Up
CREATE TABLE overview_assignments (
 task_type TEXT PRIMARY KEY CHECK (task_type IN ('chat','classification','summary','translation','featured','overview')),
 model_id TEXT NOT NULL REFERENCES ai_models(id) ON DELETE CASCADE
);
INSERT INTO overview_assignments SELECT task_type,model_id FROM model_assignments;
DROP TABLE model_assignments;
ALTER TABLE overview_assignments RENAME TO model_assignments;

-- +goose Down
CREATE TABLE original_assignments (
 task_type TEXT PRIMARY KEY CHECK (task_type IN ('chat','classification','summary','translation','featured')),
 model_id TEXT NOT NULL REFERENCES ai_models(id) ON DELETE CASCADE
);
INSERT INTO original_assignments SELECT task_type,model_id FROM model_assignments WHERE task_type <> 'overview';
DROP TABLE model_assignments;
ALTER TABLE original_assignments RENAME TO model_assignments;
