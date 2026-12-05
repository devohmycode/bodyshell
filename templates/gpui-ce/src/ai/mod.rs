//! Components for the interface of an AI product: providers and their identities, usage and quotas, a conversation
//! with an agent and its composer, a little Markdown. The pages under "AI agents" (`src/pages/`) put them to work.

// @bodyshell:if agents
pub mod chat;
pub mod composer;
pub mod frost;
// @bodyshell:end
pub mod look;
// @bodyshell:if agents
pub mod markdown;
pub mod provider;
pub mod usage;
// @bodyshell:end
