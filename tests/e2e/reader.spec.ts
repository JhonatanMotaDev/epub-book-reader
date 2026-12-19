import { test, expect } from '@playwright/test';
import path from 'node:path';

const SAMPLE_EPUB = path.resolve('tests/fixtures/sample.epub');

test.describe('Margin. EPUB Reader', () => {
  test('imports EPUB, reads paginated, changes appearance, and persists on mobile 390x844', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await expect(page.getByText('Margin.')).toBeVisible();
    await expect(page.getByText('Your library is empty')).toBeVisible();

    // Import sample EPUB
    const fileInput = page.getByTestId('epub-file-input');
    await fileInput.setInputFiles(SAMPLE_EPUB);

    // Reader opens
    await expect(page.getByTestId('epub-canvas')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('On Quiet Reading')).toBeVisible();

    // Next page
    await page.getByTestId('mobile-next-page').click();

    // Open appearance bottom sheet
    await page.getByTestId('appearance-button').click();
    await expect(page.getByText('Reading Appearance')).toBeVisible();

    // Increase font size
    const initialSize = await page.getByTestId('font-size-value').textContent();
    await page.getByRole('button', { name: 'Increase font size' }).click();
    const nextSize = await page.getByTestId('font-size-value').textContent();
    expect(nextSize).not.toBe(initialSize);

    // Switch theme to Dark
    await page.getByRole('button', { name: 'Dark' }).click();

    // Close appearance
    await page.getByRole('button', { name: 'Close appearance settings' }).click();

    // Go back to library and verify persistence
    await page.getByTestId('reader-back-button').click();
    await expect(page.getByTestId('resume-reading-button')).toBeVisible();

    // Reload and verify book is still in IndexedDB
    await page.reload();
    await expect(page.getByTestId('resume-reading-button')).toBeVisible();
  });

  test('renders 3-column desktop reader at 1440x960', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto('/');

    const fileInput = page.getByTestId('epub-file-input');
    await fileInput.setInputFiles(SAMPLE_EPUB);

    await expect(page.getByTestId('epub-canvas')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Chapters')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible();
  });
});
