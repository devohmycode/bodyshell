//! Components for the interface of an AI product: providers and their identities, usage and quotas, a conversation
//! with an agent and its composer, a little Markdown. The pages under "AI agents" (`src/pages/`) put them to work.
//!
//! Each component's line below sits in a block of its own, so that the component can be installed alone
//! (`create-bodyshell add`); `look.rs` holds what they all share. An app that is given them declares this module in
//! its `main.rs` (`mod ai;`).
// @bodyshell:if !agents
// (without the AI agents pages, the components here stay ready until the app uses them)
#![allow(dead_code, unused_imports)]
// @bodyshell:end

// The components, one file each.
// @bodyshell:if component:conversation
pub mod chat;
// @bodyshell:end
// @bodyshell:if component:composer
pub mod composer;
// @bodyshell:end
// @bodyshell:if agents
pub mod frost;
// @bodyshell:end
// @bodyshell:if component:agent-look
pub mod look;
// @bodyshell:end
// @bodyshell:if component:markdown
pub mod markdown;
// @bodyshell:end
// @bodyshell:if component:provider-identity
pub mod provider;
// @bodyshell:end
// @bodyshell:if component:usage
pub mod usage;
// @bodyshell:end
