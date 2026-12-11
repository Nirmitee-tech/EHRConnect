const ObGynService = require('../obgyn.service');

// calculateSuccessProbability is pure: it never touches the pool.
const service = new ObGynService(null);

const fresh = async (factors) => {
  const result = await service.calculateSuccessProbability('patient-1', 'cycle-1', factors);
  return result.predictions.perEmbryoTransfer.fresh;
};

describe('ObGynService.calculateSuccessProbability - BMI adjustment', () => {
  // Age 35-37 carries no age adjustment, so the base rates (50 / 40) are visible.
  const base = { age: 36 };

  it('leaves the base rates unchanged when BMI is below 30', async () => {
    expect(await fresh({ ...base, bmi: 24 })).toEqual({ clinicalPregnancy: 50, liveBirth: 40 });
    expect(await fresh({ ...base, bmi: 29.9 })).toEqual({ clinicalPregnancy: 50, liveBirth: 40 });
  });

  it('applies the -8 / -10 adjustment for BMI 30 to 34.9', async () => {
    expect(await fresh({ ...base, bmi: 30 })).toEqual({ clinicalPregnancy: 42, liveBirth: 30 });
    expect(await fresh({ ...base, bmi: 34.9 })).toEqual({ clinicalPregnancy: 42, liveBirth: 30 });
  });

  it('applies the -15 / -18 adjustment for BMI 35 and above', async () => {
    expect(await fresh({ ...base, bmi: 35 })).toEqual({ clinicalPregnancy: 35, liveBirth: 22 });
    expect(await fresh({ ...base, bmi: 42 })).toEqual({ clinicalPregnancy: 35, liveBirth: 22 });
  });

  it('skips the BMI adjustment when BMI is not provided', async () => {
    expect(await fresh({ ...base })).toEqual({ clinicalPregnancy: 50, liveBirth: 40 });
    expect(await fresh({ ...base, bmi: null })).toEqual({ clinicalPregnancy: 50, liveBirth: 40 });
  });

  it('reflects the BMI >= 35 adjustment in the frozen-transfer rates and risk category', async () => {
    const result = await service.calculateSuccessProbability('patient-1', 'cycle-1', { age: 33, bmi: 36 });

    expect(result.predictions.perEmbryoTransfer.fresh).toEqual({ clinicalPregnancy: 45, liveBirth: 32 });
    expect(result.predictions.perEmbryoTransfer.frozen).toEqual({ clinicalPregnancy: 50, liveBirth: 37 });
    expect(result.riskCategory).toBe('fair');
  });

  it('keeps the BMI 30 to 34.9 risk category unchanged', async () => {
    const result = await service.calculateSuccessProbability('patient-1', 'cycle-1', { age: 33, bmi: 31 });

    expect(result.predictions.perEmbryoTransfer.fresh).toEqual({ clinicalPregnancy: 52, liveBirth: 40 });
    expect(result.riskCategory).toBe('good');
  });
});
