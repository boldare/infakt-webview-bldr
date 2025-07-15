import React from 'react';
import Svg, { Path } from 'react-native-svg';

const ChevronIcon = ({
  size = 32,
  color = '#1E88E5',
  style,
}: {
  size?: number;
  color?: string;
  style?: any;
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" style={style}>
    <Path d="M0 0h24v24H0z" fill="none" />
    <Path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" fill={color} />
  </Svg>
);

export default ChevronIcon; 