# Changelog

All notable changes to this project will be documented in this file.

## [1.2.2] - 2024-03-21

### Added
- **Banned vs Muted Status**: Implemented clear differentiation between being banned (Access Denied overlay) and being muted (Read-only access).
- **Mandatory Moderation Reasons**: Moderators are now required to provide a reason for all bans and mutes.
- **Automated Chat Announcements**: Every ban and mute is now automatically announced in the `#general` channel for transparency.
- **Quick Ban Button**: Added a dedicated Ban button to the chat message context menu for staff members.
- **Vault Update Modal**: New modal UI to display the latest changes when users enter the Vault.

### Changed
- Updated Vault versioning to 1.2.2.
- Updated `package.json` version to 1.2.2.
- Refined moderation logic to ensure staff can only moderate users of lower rank.

### Fixed
- Fixed missing `Ban` icon import in `VaultOverlay.tsx`.
- Improved Note persistence and saving reliability.
