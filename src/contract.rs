// Copyright (c) Simple Position Contract Authors
// SPDX-License-Identifier: Apache-2.0

#![cfg_attr(target_arch = "wasm32", no_main)]

mod state;

use simple_position_contract::{SimplePositionAbi, Operation, PositionData, Position, Quaternion, RaceProgress};
use linera_sdk::{
    abi::WithContractAbi,
    views::{RootView, View},
    Contract, ContractRuntime,
};

use self::state::SimplePositionState;

linera_sdk::contract!(SimplePositionContract);

pub struct SimplePositionContract {
    state: SimplePositionState,
    runtime: ContractRuntime<Self>,
}

impl WithContractAbi for SimplePositionContract {
    type Abi = SimplePositionAbi;
}

impl Contract for SimplePositionContract {
    type Message = ();
    type InstantiationArgument = ();
    type Parameters = ();
    type EventValue = ();

    async fn load(runtime: ContractRuntime<Self>) -> Self {
        let state = SimplePositionState::load(runtime.root_view_storage_context())
            .await
            .expect("Failed to load state");
        SimplePositionContract { state, runtime }
    }

    async fn instantiate(&mut self, _argument: ()) {
        // Initialize with default position data
        self.state.position_data.set(None);
    }

    async fn execute_operation(&mut self, operation: Operation) -> () {
        match operation {
            Operation::SetPositionData { 
                player_name,
                player_color,
                position, 
                quaternion,
                race_progress,
                finish_time
            } => {
                let position_data = PositionData {
                    player_name,
                    player_color,
                    position,
                    quaternion,
                    race_progress,
                    finish_time,
                };
                
                self.state.position_data.set(Some(position_data));
            }
            
            Operation::GetPositionData => {
                // This operation doesn't modify state, just allows querying position data
                // The actual data can be queried through the service
            }
        }
    }

    async fn execute_message(&mut self, _message: Self::Message) {
        // No messages to process in this simple contract
    }

    async fn store(mut self) {
        let _ = self.state.save().await;
    }
}