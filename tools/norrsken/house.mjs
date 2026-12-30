import { club } from './club.mjs';
import { courts, hall } from './hall.mjs';
import { rooftop } from './roof.mjs';
import { stairwell } from './stairwell.mjs';
import { first, second, third } from './storeys.mjs';
import { spa } from './spa.mjs';
import { studio } from './studio.mjs';
export const house = () => [spa(), studio(hall()), first(), second(), third(), club(), rooftop(), stairwell(), courts()];
