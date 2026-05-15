import html2pdf from 'html2pdf.js';
import { format } from 'date-fns';

/**
 * Generates and downloads a PDF for the given travel plan using html2pdf.js
 * This approach renders HTML to PDF, natively supporting Unicode/Korean characters.
 * 
 * @param {Object} plan - The travel plan object (title, city, country, etc.)
 * @param {Object} itinerary - The itinerary object (start_date, end_date)
 * @param {Array} activities - List of activities/wishlist items for this plan
 */
export const generateItineraryPDF = async (plan, itinerary, activities) => {
  // 1. Create a temporary container element
  const element = document.createElement('div');
  // Use generic system fonts that support Korean (AppleSDGothicNeo, Malgun Gothic, etc.)
  element.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Malgun Gothic", "Apple SD Gothic Neo", "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  element.style.color = '#1f2937'; // text-gray-800
  element.style.padding = '40px';
  element.style.maxWidth = '800px';
  element.style.backgroundColor = '#ffffff';

  // 2. Build HTML Content string
  let htmlContent = '';

  // --- Header Section ---
  htmlContent += `
    <div style="margin-bottom: 30px; border-bottom: 2px solid #2563eb; padding-bottom: 20px;">
        <h1 style="color: #2563eb; margin: 0; font-size: 28px; line-height: 1.2;">${plan.title || 'Travel Itinerary'}</h1>
        <p style="color: #6b7280; margin: 8px 0 0 0; font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em;">
            ${plan.city || ''}${plan.city && plan.country ? ', ' : ''}${plan.country || ''}
        </p>
  `;

  // --- Dates Section ---
  if (itinerary) {
    const dateText = `${format(new Date(itinerary.start_date), 'MMMM d, yyyy')} - ${format(new Date(itinerary.end_date), 'MMMM d, yyyy')}`;
    htmlContent += `
        <p style="margin: 8px 0 0 0; font-weight: 600; color: #374151; font-size: 14px;">${dateText}</p>
    `;
  }
  htmlContent += `</div>`;

  // --- Content Processing ---
  // Group activities by day
  const itemsByDay = {};
  const unscheduledItems = [];

  activities.forEach(item => {
    if (item.day_number) {
      if (!itemsByDay[item.day_number]) {
        itemsByDay[item.day_number] = [];
      }
      itemsByDay[item.day_number].push(item);
    } else {
      unscheduledItems.push(item);
    }
  });

  // Sort items within days by order_index
  Object.keys(itemsByDay).forEach(day => {
    itemsByDay[day].sort((a, b) => (a.order_index || 0) - (b.order_index || 0));
  });

  const days = Object.keys(itemsByDay).sort((a, b) => Number(a) - Number(b));

  if (days.length === 0 && unscheduledItems.length === 0) {
    htmlContent += `<p style="text-align: center; color: #9ca3af; margin-top: 40px;">No activities planned yet.</p>`;
  }

  // --- Day Tables ---
  days.forEach(dayNum => {
    const dayDate = itinerary 
      ? format(new Date(new Date(itinerary.start_date).getTime() + (Number(dayNum) - 1) * 24 * 60 * 60 * 1000), 'EEEE, MMMM d')
      : `Day ${dayNum}`;
    
    htmlContent += `
      <div style="margin-bottom: 30px; page-break-inside: avoid;">
          <h3 style="background-color: #f3f4f6; padding: 10px 15px; border-radius: 6px; margin-bottom: 15px; color: #111827; font-size: 16px; font-weight: 700; border-left: 4px solid #2563eb;">
              Day ${dayNum} <span style="font-weight: 400; color: #6b7280; font-size: 14px; margin-left: 8px;">| ${dayDate}</span>
          </h3>
          <table style="width: 100%; border-collapse: collapse; font-size: 12px; table-layout: fixed;">
              <thead>
                  <tr style="background-color: #eff6ff; color: #1e40af; border-bottom: 1px solid #dbeafe;">
                      <th style="padding: 10px; text-align: left; width: 15%; font-weight: 600;">Time</th>
                      <th style="padding: 10px; text-align: left; width: 40%; font-weight: 600;">Activity</th>
                      <th style="padding: 10px; text-align: left; width: 15%; font-weight: 600;">Category</th>
                      <th style="padding: 10px; text-align: left; width: 30%; font-weight: 600;">Location</th>
                  </tr>
              </thead>
              <tbody>
    `;

    itemsByDay[dayNum].forEach((item, index) => {
      const rowBg = index % 2 === 0 ? '#ffffff' : '#f9fafb';
      // Basic text cleaning to handle potential nulls
      const time = item.visit_time || '-';
      const name = item.place_name || 'Unknown Place';
      const category = item.category || '-';
      const location = item.location || '-';

      htmlContent += `
          <tr style="background-color: ${rowBg}; border-bottom: 1px solid #e5e7eb;">
              <td style="padding: 10px; vertical-align: top; color: #4b5563;">${time}</td>
              <td style="padding: 10px; vertical-align: top; font-weight: 600; color: #111827;">${name}</td>
              <td style="padding: 10px; vertical-align: top;"><span style="color: #0369a1; font-weight: 600; font-size: 11px;">${category}</span></td>
              <td style="padding: 10px; vertical-align: top; color: #4b5563; overflow-wrap: break-word;">${location}</td>
          </tr>
      `;
    });

    htmlContent += `
              </tbody>
          </table>
      </div>
    `;
  });

  // --- Unscheduled Items ---
  if (unscheduledItems.length > 0) {
    htmlContent += `
      <div style="margin-bottom: 30px; page-break-inside: avoid;">
          <h3 style="background-color: #f3f4f6; padding: 10px 15px; border-radius: 6px; margin-bottom: 15px; color: #111827; font-size: 16px; font-weight: 700; border-left: 4px solid #9ca3af;">
              Unscheduled Places
          </h3>
          <table style="width: 100%; border-collapse: collapse; font-size: 12px; table-layout: fixed;">
              <thead>
                  <tr style="background-color: #f3f4f6; color: #374151; border-bottom: 1px solid #e5e7eb;">
                      <th style="padding: 10px; text-align: left; width: 45%; font-weight: 600;">Place Name</th>
                      <th style="padding: 10px; text-align: left; width: 20%; font-weight: 600;">Category</th>
                      <th style="padding: 10px; text-align: left; width: 35%; font-weight: 600;">Location</th>
                  </tr>
              </thead>
              <tbody>
    `;

    unscheduledItems.forEach((item, index) => {
      const rowBg = index % 2 === 0 ? '#ffffff' : '#f9fafb';
      htmlContent += `
          <tr style="background-color: ${rowBg}; border-bottom: 1px solid #e5e7eb;">
              <td style="padding: 10px; vertical-align: top; font-weight: 600; color: #111827;">${item.place_name}</td>
              <td style="padding: 10px; vertical-align: top;"><span style="color: #4b5563; font-weight: 600; font-size: 11px;">${item.category || '-'}</span></td>
              <td style="padding: 10px; vertical-align: top; color: #4b5563;">${item.location || '-'}</td>
          </tr>
      `;
    });

    htmlContent += `</tbody></table></div>`;
  }

  // --- Footer ---
  htmlContent += `
    <div style="margin-top: 50px; text-align: center; font-size: 10px; color: #9ca3af; border-top: 1px solid #e5e7eb; padding-top: 15px;">
        <p>Generated by MyTravelMate • Discover Your Perfect Journey</p>
    </div>
  `;

  // Set innerHTML
  element.innerHTML = htmlContent;

  // 3. Configure html2pdf options
  const safeTitle = (plan.title || 'itinerary').replace(/[^a-z0-9]/gi, '_').toLowerCase();
  
  const options = {
    margin:       10, // mm
    filename:     `${safeTitle}_itinerary.pdf`,
    image:        { type: 'jpeg', quality: 1.0 },
    html2canvas:  {
      scale: 3,
      useCORS: true,
      letterRendering: true,
      backgroundColor: '#ffffff',
      logging: false,
    },
    jsPDF: {
      unit: 'mm',
      format: 'a4',
      orientation: 'portrait',
      compress: true,
      precision: 16,
    },
    pagebreak: { mode: ['css', 'legacy'] },
  };

  // 4. Generate and Save
  // html2pdf is imported as a module, so we instantiate it
  await html2pdf().set(options).from(element).save();
};