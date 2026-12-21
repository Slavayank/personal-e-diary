import {it,expect} from 'vitest'
import {activityDuration,shiftActivityDate} from './activity'
it('changes year and handles leap days',()=>{
 expect(shiftActivityDate('2025-01-01',-1)).toBe('2024-12-31')
 expect(shiftActivityDate('2024-03-01',-1)).toBe('2024-02-29')
})
it('formats time',()=>{
 expect(activityDuration(0)).toBe('0 min')
 expect(activityDuration(1000)).toBe('1 s')
 expect(activityDuration(3660000)).toBe('1 h 1 min')
})