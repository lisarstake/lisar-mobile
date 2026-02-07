import { StatusBar } from 'expo-status-bar';
import { AlertProvider } from './src/contexts/AlertContext';
import { AuthProvider } from './src/contexts/AuthContext';
import { WalletProvider } from './src/contexts/WalletContext';
import { DelegationProvider } from './src/contexts/DelegationContext';
import { OrchestratorProvider } from './src/contexts/OrchestratorContext';
import { TransactionProvider } from './src/contexts/TransactionContext';
import { NotificationProvider } from './src/contexts/NotificationContext';
import { PortfolioProvider } from './src/contexts/PortfolioContext';
import { WalletCardProvider } from './src/contexts/WalletCardContext';
import { CampaignProvider } from './src/contexts/CampaignContext';
import { AppNavigator } from './src/navigation/AppNavigator';

export default function App() {
  return (
    <AlertProvider>
      <AuthProvider>
      <WalletProvider>
        <DelegationProvider>
          <OrchestratorProvider>
            <TransactionProvider>
              <NotificationProvider>
                <PortfolioProvider>
                  <WalletCardProvider>
                    <CampaignProvider>
                      <StatusBar style="light" />
                      <AppNavigator />
                    </CampaignProvider>
                  </WalletCardProvider>
                </PortfolioProvider>
              </NotificationProvider>
            </TransactionProvider>
          </OrchestratorProvider>
        </DelegationProvider>
      </WalletProvider>
    </AuthProvider>
    </AlertProvider>
  );
}
