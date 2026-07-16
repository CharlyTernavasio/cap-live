ALTER TABLE users
  ADD COLUMN IF NOT EXISTS allowed_verticals TEXT[] DEFAULT '{}';

-- ADMIN y SUPER_ADMIN tienen acceso a todo (array vacío = sin restricción)
-- OPERATOR, VIEWER, EXPERIENCE pueden tener verticales específicos
COMMENT ON COLUMN users.allowed_verticals IS
  'Empty array means access to all verticals. Non-empty means restricted to listed verticals.';
