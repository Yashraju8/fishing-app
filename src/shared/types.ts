export type SpotType = 'jetty' | 'breakwall' | 'beach' | 'boat_ramp' | 'lake' | 'fishing_spot';
export type ZoneStatus = 'no-take' | 'restricted' | 'allowed-with-rules' | 'none';
export type ZoneSource = 'nsw-dpi' | 'capad';

export interface SpotProps {
  id: string;
  type: SpotType;
  name?: string;
  zone: ZoneStatus;
  zoneName?: string;
  zoneSource?: ZoneSource;
  nearNoTake?: string;
  nearNoTakeSource?: ZoneSource;
  parkingM?: number;
  toiletsM?: number;
  fish?: string; // encodeFish output: fish recorded within 3 km, top 10
}

export interface ZoneProps {
  name: string;
  status: Exclude<ZoneStatus, 'none'>;
  zoneType: string;
  source: ZoneSource;
}

export type SelectedPlace =
  | { kind: 'spot'; lon: number; lat: number; spot: SpotProps }
  | { kind: 'point'; lon: number; lat: number; zone: ZoneProps | null; nearSpot?: SpotProps | null };
