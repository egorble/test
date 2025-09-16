// Copyright (c) Simple Position Contract Authors
// SPDX-License-Identifier: Apache-2.0

/*! ABI of the Simple Position Contract */

use async_graphql::{Request, Response};
use linera_sdk::linera_base_types::{ContractAbi, ServiceAbi};
use serde::{Deserialize, Serialize};

pub struct SimplePositionAbi;

impl ContractAbi for SimplePositionAbi {
    type Operation = Operation;
    type Response = ();
}

impl ServiceAbi for SimplePositionAbi {
    type Query = Request;
    type QueryResponse = Response;
}

// Position data structure - using strings to avoid serialization issues with f64
#[derive(Debug, Clone, Serialize, Deserialize, async_graphql::SimpleObject)]
pub struct Position {
    pub x: String,
    pub y: String,
    pub z: String,
}

// Quaternion data structure - using strings to avoid serialization issues with f64
#[derive(Debug, Clone, Serialize, Deserialize, async_graphql::SimpleObject)]
pub struct Quaternion {
    pub x: String,
    pub y: String,
    pub z: String,
    pub w: String,
}

// Race progress data structure - using strings for f64 values
#[derive(Debug, Clone, Serialize, Deserialize, async_graphql::SimpleObject)]
pub struct RaceProgress {
    pub current_gate_index: u32,
    pub distance_to_next_gate: String,
}

// Combined position and quaternion data
#[derive(Debug, Clone, Serialize, Deserialize, async_graphql::SimpleObject)]
pub struct PositionData {
    pub player_name: String,
    pub player_color: String,
    pub position: Position,
    pub quaternion: Quaternion,
    pub race_progress: RaceProgress,
    pub finish_time: Option<String>, // Using String instead of Option<f64>
}

#[derive(Debug, Serialize, Deserialize)]
pub enum Operation {
    // Set position and quaternion data
    SetPositionData {
        player_name: String,
        player_color: String,
        position: Position,
        quaternion: Quaternion,
        race_progress: RaceProgress,
        finish_time: Option<String>, // Using String instead of Option<f64>
    },
    
    // Get position and quaternion data
    GetPositionData,
}