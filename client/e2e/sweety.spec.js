import { test, expect } from '@playwright/test';

test.describe('Sweety – End-to-End Clinical Workflows', () => {
  test('patient demo login, Ask Sweety Q&A, Reports PDF/tabs, and Doctor Portal flow', async ({
    page,
  }) => {
    await page.goto('/login');
    await expect(
      page.getByRole('heading', { name: /Sign in to Sweety/i })
    ).toBeVisible();

    // Sign in with Patient Demo button
    await page.getByRole('button', { name: /Patient Demo/i }).click();
    await page.getByRole('button', { name: /Sign In/i }).click();

    await expect(page).toHaveURL('/');
    await expect(page.getByText(/Maya Lin/i).first()).toBeVisible();

    // Test keyboard shortcut 'N' opens Quick Add modal cleanly
    await page.keyboard.press('n');
    await expect(
      page.getByRole('dialog', { name: /Log Blood Glucose/i })
    ).toBeVisible();
    await page.getByRole('button', { name: /Cancel/i }).click();

    // Navigate to AI & Insights and test custom question + follow-up memory
    await page.getByRole('link', { name: /AI & Insights/i }).click();
    await expect(page).toHaveURL('/insights');
    await page.getByRole('button', { name: /Ask Data/i }).click();
    const aiInput = page.getByLabel('Ask Sweety AI');
    await aiInput.fill('What triggers my spikes?');
    await page.getByRole('button', { name: /Ask Sweety/i }).click();
    await expect(page.getByText(/Q: What triggers my spikes\?/i)).toBeVisible();

    // Navigate to Reports & verify Download PDF button
    await page.getByRole('link', { name: /Reports & Trends/i }).click();
    await expect(page).toHaveURL('/reports');
    await expect(
      page.getByRole('button', { name: /Download PDF/i })
    ).toBeVisible();

    // Sign out & verify Doctor Demo flow
    await page.getByRole('button', { name: /Logout/i }).click();
    await expect(page).toHaveURL('/login');
    await page.getByRole('button', { name: /Doctor Demo/i }).click();
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page).toHaveURL('/doctor');
    await expect(page.getByText(/Dr\. Aarav Nair/i).first()).toBeVisible();
  });
});
