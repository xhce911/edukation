# Local Lite Context

The project owns this local reduced operating layer. Skills are direct children of `agents/skills/`, use JSON stdin/stdout, declare side effects, and must not assume an external project manager.

Local checks are bounded and read-only unless the project explicitly documents a safe local state operation.
