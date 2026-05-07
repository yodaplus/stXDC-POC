import { task } from 'hardhat/config'
import { HardhatRuntimeEnvironment } from 'hardhat/types'

/**
 * lz:deploy - Deploy LayerZero OFT contracts to all configured networks
 *
 * Usage:
 *   npx hardhat lz:deploy                    # Deploy to all networks
 *   npx hardhat lz:deploy --network eth_sepolia  # Deploy to specific network
 */
task('lz:deploy', 'Deploy LayerZero OFT contracts')
    .addOptionalParam('network', 'Specific network to deploy to (optional)', undefined, undefined)
    .setAction(async (taskArgs: any, hre: HardhatRuntimeEnvironment) => {
        console.log('🚀 LayerZero OFT Deployment Started\n')

        // Get all configured networks
        const networkNames = Object.keys(hre.config.networks).filter((n) => n !== 'hardhat')

        // If specific network provided, deploy only to that network
        const networksToDeployTo = taskArgs.network ? [taskArgs.network] : networkNames

        for (const networkName of networksToDeployTo) {
            if (!hre.config.networks[networkName]) {
                console.warn(`⚠️  Network "${networkName}" not found in hardhat config. Skipping...`)
                continue
            }

            console.log(`\n📦 Deploying to ${networkName}...`)
            try {
                // Switch to the network
                await hre.run('deploy', { network: networkName, tags: 'MyOFT,MyOFTAdapter,MyERC20Mock' })
                console.log(`✅ ${networkName} deployment completed`)
            } catch (error) {
                console.error(`❌ ${networkName} deployment failed:`, error)
            }
        }

        console.log('\n✅ LayerZero OFT Deployment Completed')
        console.log('\n📋 Next Steps:')
        console.log('1. Verify deployments in deployments/ folder')
        console.log('2. Check deployment artifacts: cat deployments/<network>/<Contract>.json')
        console.log('3. Run LayerZero configuration: npx hardhat lz:oft:peers --src-eid <EID>')
        console.log(
            '4. Send tokens: npx hardhat lz:oft:send --src-eid <SRC> --dst-eid <DST> --amount 50 --to <ADDRESS>'
        )
    })
