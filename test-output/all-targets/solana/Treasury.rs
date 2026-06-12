use anchor_lang::prelude::*;

declare_id!("11111111111111111111111111111111");

#[program]
pub mod treasury {
    use super::*;

    pub fn initialize(ctx: Context<Execute>) -> Result<()> {
      owner = ctx.accounts.authority.key();
      total = 0;
        Ok(())
    }
    pub fn deposit(ctx: Context<Execute>, amount: u64) -> Result<()> {
      require!(amount > 0, SmartContractFactoryError::Custom("Amount must be positive".into()));
      total = total + amount;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Execute<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
}

#[error_code]
pub enum SmartContractFactoryError {
    #[msg("Native transfers are unsupported in this generated template")]
    NativeTransfersUnsupported,
    #[msg("Custom runtime error")]
    Custom(String),
}

#[account]
pub struct TreasuryState {
    pub owner: Pubkey,
    pub total: u64,
}
