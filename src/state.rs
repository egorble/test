// Copyright (c) Simple Position Contract Authors
// SPDX-License-Identifier: Apache-2.0

use linera_sdk::views::{linera_views, RegisterView, RootView, ViewStorageContext};
use simple_position_contract::PositionData;

/// The application state for Simple Position Contract
#[derive(RootView)]
#[view(context = ViewStorageContext)]
pub struct SimplePositionState {
    // Store position data for each chain
    pub position_data: RegisterView<Option<PositionData>>,
}