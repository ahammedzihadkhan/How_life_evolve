import { CentralDogmaLab } from './labs/bioinformatics/CentralDogmaLab';
import { SequenceExplorerLab } from './labs/bioinformatics/SequenceExplorerLab';
import { DotPlotLab } from './labs/bioinformatics/DotPlotLab';
import { GlobalAlignmentLab } from './labs/bioinformatics/GlobalAlignmentLab';
import { LocalAlignmentBlosumLab } from './labs/bioinformatics/LocalAlignmentBlosumLab';
import { BlastSeedLab } from './labs/bioinformatics/BlastSeedLab';
import { PhylogenyLab } from './labs/bioinformatics/PhylogenyLab';
import { DeBruijnLab } from './labs/bioinformatics/DeBruijnLab';
import { HmmViterbiLab } from './labs/bioinformatics/HmmViterbiLab';
import { StructureVolcanoLab } from './labs/bioinformatics/StructureVolcanoLab';

import { PublicationGrowthLab } from './labs/bioinformetrics/PublicationGrowthLab';
import { HIndexSimulatorLab } from './labs/bioinformetrics/HIndexSimulatorLab';
import { BibliometricLawsLab } from './labs/bioinformetrics/BibliometricLawsLab';
import { PubMedMeshTfIdfLab } from './labs/bioinformetrics/PubMedMeshTfIdfLab';
import { CoAuthorshipGraphLab } from './labs/bioinformetrics/CoAuthorshipGraphLab';
import { ScienceMappingLab } from './labs/bioinformetrics/ScienceMappingLab';
import { BurstDetectionLab } from './labs/bioinformetrics/BurstDetectionLab';
import { AltmetricsPredictorLab } from './labs/bioinformetrics/AltmetricsPredictorLab';

import { MutationRepairLab } from './labs/molbio/MutationRepairLab';
import { OperonLogicLab } from './labs/molbio/OperonLogicLab';
import { ChromatinSplicingLab } from './labs/molbio/ChromatinSplicingLab';
import { ReplicationRecombLab } from './labs/molbio/ReplicationRecombLab';
import { GenomeArchitectureLab } from './labs/molbio/GenomeArchitectureLab';

import { WrightFisherLab } from './labs/evolution/WrightFisherLab';
import { CoalescentTreeLab } from './labs/evolution/CoalescentTreeLab';
import { NeutralityTestsLab } from './labs/evolution/NeutralityTestsLab';
import { EvdStatisticsLab } from './labs/evolution/EvdStatisticsLab';
import { HumanEvoCasesLab } from './labs/evolution/HumanEvoCasesLab';

import { DriftBarrierLab } from './labs/cellbio/DriftBarrierLab';
import { SubfunctionalizationLab } from './labs/cellbio/SubfunctionalizationLab';
import { CellularBudgetLab } from './labs/cellbio/CellularBudgetLab';
import { StabilityProofreadLab } from './labs/cellbio/StabilityProofreadLab';
import { MullersRatchetLab } from './labs/cellbio/MullersRatchetLab';

interface LabRendererProps {
  componentId: string;
}

export function LabRenderer({ componentId }: LabRendererProps) {
  switch (componentId) {
    case 'bioinfo-ch1':
      return <CentralDogmaLab />;
    case 'bioinfo-ch2':
      return <SequenceExplorerLab />;
    case 'bioinfo-ch3':
      return <DotPlotLab />;
    case 'bioinfo-ch4':
      return <GlobalAlignmentLab />;
    case 'bioinfo-ch5':
      return <LocalAlignmentBlosumLab />;
    case 'bioinfo-ch6':
      return <BlastSeedLab />;
    case 'bioinfo-ch7':
      return <PhylogenyLab />;
    case 'bioinfo-ch8':
      return <DeBruijnLab />;
    case 'bioinfo-ch9':
      return <HmmViterbiLab />;
    case 'bioinfo-ch10':
      return <StructureVolcanoLab />;
    case 'bioinfm-ch1':
      return <PublicationGrowthLab />;
    case 'bioinfm-ch2':
      return <HIndexSimulatorLab />;
    case 'bioinfm-ch3':
      return <BibliometricLawsLab />;
    case 'bioinfm-ch4':
      return <PubMedMeshTfIdfLab />;
    case 'bioinfm-ch5':
      return <CoAuthorshipGraphLab />;
    case 'bioinfm-ch6':
      return <ScienceMappingLab />;
    case 'bioinfm-ch7':
      return <BurstDetectionLab />;
    case 'bioinfm-ch8':
      return <AltmetricsPredictorLab />;
    case 'molbio-ch1':
      return <MutationRepairLab />;
    case 'molbio-ch2':
      return <OperonLogicLab />;
    case 'molbio-ch3':
      return <ChromatinSplicingLab />;
    case 'molbio-ch4':
      return <ReplicationRecombLab />;
    case 'molbio-ch5':
      return <GenomeArchitectureLab />;
    case 'evo-ch1':
      return <WrightFisherLab />;
    case 'evo-ch2':
      return <CoalescentTreeLab />;
    case 'evo-ch3':
      return <NeutralityTestsLab />;
    case 'evo-ch4':
      return <EvdStatisticsLab />;
    case 'evo-ch5':
      return <HumanEvoCasesLab />;
    case 'cell-ch1':
      return <DriftBarrierLab />;
    case 'cell-ch2':
      return <SubfunctionalizationLab />;
    case 'cell-ch3':
      return <CellularBudgetLab />;
    case 'cell-ch4':
      return <StabilityProofreadLab />;
    case 'cell-ch5':
      return <MullersRatchetLab />;
    default:
      return (
        <div className="rounded-[12px] border border-dashed border-[var(--hairline-strong)] p-6 text-center text-sm text-[var(--ink-muted)]">
          Loading interactive lab...
        </div>
      );
  }
}
