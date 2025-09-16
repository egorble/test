// Copyright (c) Simple Position Contract Authors
// SPDX-License-Identifier: Apache-2.0

#![cfg_attr(target_arch = "wasm32", no_main)]

mod state;

use std::sync::Arc;

use async_graphql::{EmptySubscription, Object, Request, Response, Schema};
use linera_sdk::{
    linera_base_types::WithServiceAbi,
    views::View,
    Service, 
    ServiceRuntime,
};
use simple_position_contract::{SimplePositionAbi, PositionData, Position, Quaternion, RaceProgress, Operation};

use self::state::SimplePositionState;

linera_sdk::service!(SimplePositionService);

pub struct SimplePositionService {
    state: SimplePositionState,
    runtime: Arc<ServiceRuntime<Self>>,
}

impl WithServiceAbi for SimplePositionService {
    type Abi = SimplePositionAbi;
}

impl Service for SimplePositionService {
    type Parameters = ();

    async fn new(runtime: ServiceRuntime<Self>) -> Self {
        let state = SimplePositionState::load(runtime.root_view_storage_context())
            .await
            .expect("Failed to load state");
        SimplePositionService {
            state,
            runtime: Arc::new(runtime),
        }
    }

    async fn handle_query(&self, request: Request) -> Response {
        let position_data = self.state.position_data.get().clone();
        
        let schema = Schema::build(
            QueryRoot {
                position_data,
            },
            MutationRoot {
                runtime: self.runtime.clone(),
            },
            EmptySubscription,
        )
        .finish();
        
        schema.execute(request).await
    }
}

struct QueryRoot {
    position_data: Option<PositionData>,
}

#[Object]
impl QueryRoot {
    /// Get the current position and quaternion data
    async fn position_data(&self) -> &Option<PositionData> {
        &self.position_data
    }
}

struct MutationRoot {
    runtime: Arc<ServiceRuntime<SimplePositionService>>,
}

#[Object]
impl MutationRoot {
    /// Set the position and quaternion data
    async fn set_position_data(
        &self, 
        player_name: String,
        player_color: String,
        position_x: String, 
        position_y: String, 
        position_z: String,
        quaternion_x: String,
        quaternion_y: String,
        quaternion_z: String,
        quaternion_w: String,
        current_gate_index: u32,
        distance_to_next_gate: String,
        finish_time: Option<String>
    ) -> String {
        let position = Position {
            x: position_x,
            y: position_y,
            z: position_z,
        };
        
        let quaternion = Quaternion {
            x: quaternion_x,
            y: quaternion_y,
            z: quaternion_z,
            w: quaternion_w,
        };
        
        let race_progress = RaceProgress {
            current_gate_index,
            distance_to_next_gate,
        };
        
        self.runtime.schedule_operation(
            &Operation::SetPositionData { 
                player_name,
                player_color,
                position, 
                quaternion,
                race_progress,
                finish_time
            }
        );
        
        "Position data updated successfully".to_string()
    }
    
    /// Get position data (query operation)
    async fn get_position_data(&self) -> Option<PositionData> {
        // This is just for consistency, actual querying is done through the QueryRoot
        None
    }
}