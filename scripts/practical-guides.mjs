function guide(slug, topic, title, description, body, tool = '') {
  return { slug, topic, title, description, body, tool, datePublished: '2026-12-28' };
}

function form(type, fields, action) {
  return '<form class="tool" data-tool="' + type + '" autocomplete="off"><fieldset disabled><legend>Runs in your browser · No upload</legend>' +
    fields + '<button type="submit">' + action + '</button> <button type="reset">Clear</button></fieldset>' +
    '<div role="status" aria-live="polite"></div><div class="result"></div>' +
    '<noscript>Enable JavaScript to use this tool. The guide below also works without it.</noscript></form>';
}
const accept = 'accept="image/jpeg,image/png,image/webp"';
export const tools = [
  guide('image-compressor', 'Image compressor', 'Compress a photo to a KB limit',
    'Set a size limit, preview the JPEG and check the new dimensions before you upload a photo to a form.',
    `<h2 id="budget">Choose a working limit</h2>
<p>Suppose a portal accepts a photograph up to 200 KB and requires at least 600 × 800 pixels. Try 195 KB in the box. This tool uses 1,000 bytes per KB and checks the actual exported file against the limit. The extra 5 KB gives you a little room if a later step rewrites the file.</p>
<p>Check the two reported dimensions separately. A 1,200 × 750 landscape photo meets the width requirement and misses the height requirement. Raising JPEG quality will never turn it into a portrait. Crop a copy of the original to the required shape before compressing.</p>
<h2 id="detail">Inspect the smallest important detail</h2>
<p>Open the download at actual size. For a portrait, look at the edge of the glasses and the hairline against the background. For a scanned form, look at a decimal point, a thin signature stroke and the inside of a small letter. If a dot blends into the background, retake the photo closer in even light. A busy tabletop consumes bytes you could spend on lettering.</p>
<h2 id="tradeoff">What happens to the original?</h2>
<p>The browser draws a still image on white, with a maximum long edge of 4,096 pixels. It tries JPEG at several quality settings. When even the lowest trial exceeds your budget, it reduces both dimensions by about a fifth and tries again. The reported dimensions belong to the exported copy. A small PNG with flat colours can grow when converted to JPEG, so compare the sizes before replacing anything.</p>
<p>Keep originals for field records. The export doesn't preserve original camera metadata or transparency. If the form requires an exact pixel size or a transparent signature, use the <a href="prepare-document-upload.html">document upload checklist</a> before choosing a format.</p>`,
    form('compress', `<label>Choose a photo<input name="photos" type="file" ${accept} required><small>JPG, PNG or WebP · Up to 20 MB and 40 megapixels</small></label><label>Maximum size in KB<input name="kb" type="number" min="10" max="20000" value="200" required></label>`, 'Compress photo')),
  guide('photos-to-pdf', 'Photos to PDF', 'Make an A4 PDF from photos',
    'Arrange scans in reading order and export a single PDF. Each photo gets its own portrait or landscape page.',
    `<h2 id="packet">Build a three-page packet</h2>
<p>Imagine a maintenance request with a signed cover sheet, a wide photo of the room and a close-up of a damaged fitting. Choose the cover first, then add the two photos. Check the numbered list. A phone may return the newest shot first, and a filename such as IMG_10 can sort ahead of IMG_2. Use the arrows to place the room before the detail. Remove any duplicate before exporting.</p>
<p>Open the result in a PDF reader with thumbnails visible. Page one should read upright, page two should locate the fitting within the room, and page three should make the defect easy to see. If two photos look alike, include a small location label in the original shot or create a <a href="field-photo-report.html">captioned field report</a>.</p>
<h2 id="fit">Understand the white space</h2>
<p>The converter leaves a margin of about 10 mm on each side. It fits the whole picture inside the printable area without stretching. A square image on a portrait page will leave more space above and below it. For a receipt with lots of empty desk around it, crop the desk out before conversion so that the printed digits are larger.</p>
<h2 id="verify">Check the exported copy</h2>
<p>Images are flattened onto white and encoded as JPEG at up to 2,400 pixels on the long side. Zoom into a line of text and inspect the final digit of every total. A photo PDF contains pixels. You won't be able to select the text without a separate OCR step. If your recipient asks for searchable text or a digitally signed document, send the original document in the requested format.</p>
<p>For a strict attachment limit, compare the finished PDF size with the limit. Adding the sizes of the source files is unreliable because each image is encoded again.</p>`,
    form('pdf', `<label>Add photos<input name="photos" type="file" ${accept} multiple><small>Up to 12 JPG, PNG or WebP files · 20 MB and 40 megapixels each</small></label><ol aria-label="Page order"></ol>`, 'Create PDF')),
  guide('gps-converter', 'GPS converter', 'Convert decimal coordinates and DMS',
    'Check a pair of field coordinates in decimal degrees and degrees, minutes and seconds before copying them into a report.',
    `<h2 id="calculation">Read a coordinate from a photo stamp</h2>
<p>Take the sample latitude 20° 15′ 36″ N. Divide the minutes by 60 and the seconds by 3,600. Adding 20 + 0.25 + 0.01 gives 20.26°. The sample longitude 85° 49′ 12″ E becomes 85.82°. Enter one value per field. You can mix a decimal latitude with a DMS longitude.</p>
<pre>20 15 36 N     → 20.2600000
85 49 12 E     → 85.8200000</pre>
<p>Change E to W and repeat. Only the longitude should switch sign. For a point just south of the equator, enter 0 15 0 S. The answer is −0.25, because the hemisphere applies to the entire angle. Type a normal minus sign when entering a negative decimal.</p>
<h2 id="order">Catch a plausible swap</h2>
<p>Both 20.26 and 85.82 fit inside the latitude range. Range checks alone will accept them in either order. Compare the headings on the source with the receiving fields. A spreadsheet might use X for longitude and Y for latitude. This converter always prints latitude first. Keep the original headings when you copy a pair for review.</p>
<h2 id="rounding">Keep uncertainty visible</h2>
<p>Try 12.9999999. At two decimal places of seconds the DMS display carries to 13° 0′ 0.00″. The decimal display retains the extra digits. If you convert that rounded label back, a tiny difference is expected. Keep the device reading and any reported accuracy alongside the converted label. A format change cannot improve the position estimate or transform between map reference systems.</p>
<p>For a repeat visit, <a href="repeat-photo-points.html">record a fixed viewpoint</a> as well as the coordinates.</p>`,
    form('gps', '<label>Latitude<input name="lat" placeholder="20 15 36 N" maxlength="64" required></label><label>Longitude<input name="lon" placeholder="85.82" maxlength="64" required></label><small>Use a decimal point. Include N, S, E or W for DMS.</small><br>', 'Convert pair')),
  guide('qr-generator', 'QR generator', 'Create a QR code for a link or text',
    'Generate a PNG locally, then check the destination and test the printed size before putting the code on a handout.',
    `<h2 id="destination">Choose a destination that can survive an update</h2>
<p>For an install card, try <code>https://baisalya.com/surveycam/</code>. Include the full scheme so a scanner can recognise a web link. The product page can keep the same address through several releases. A code pointing at a specific build filename can outlive that download. Print the readable web address below the code so people can check it or type it manually.</p>
<p>This generator encodes the trimmed text itself as UTF-8. It never visits the address. The PNG contains no redirect service, and it cannot be edited after printing. Scan the preview and compare the final spelling with your intended address. Avoid private links with temporary access tokens.</p>
<h2 id="layout">Budget for the white border</h2>
<p>The module count tells you how many small squares span the pattern. The image adds four white squares on every edge. For a result with 29 modules, the complete width is 37 squares. At a printed width of 37 mm, each square occupies 1 mm. A longer address may raise the module count, making the squares smaller in the same space.</p>
<p>Leave that white border intact. Keep the downloaded PNG instead of taking a screenshot of the preview. Avoid placing a logo over the centre or letting a background pattern show through the margin.</p>
<h2 id="proof">Prove the final print</h2>
<p>Print one copy at actual size. Try it on two phones at the intended reading distance, including under the lighting where the card will sit. If only the screen version scans, compare the printed edges for blur and glare. Increase the printed width or shorten the link, then test a fresh proof.</p>
<p>Built with <a href="vendor/qr-license.txt">Kazuhiko Arase’s QR encoder</a> using error correction level M.</p>`,
    form('qr', '<label>Website address or text<textarea name="payload" rows="3" placeholder="https://baisalya.com/surveycam/" maxlength="500" required></textarea><small>Up to 500 UTF-8 bytes · Outer whitespace is trimmed</small></label>', 'Generate QR code')),
  guide('json-checker', 'JSON checker', 'Check and format a JSON payload',
    'Find syntax errors, inspect nested values and download a readable copy without changing the spelling of large numbers.',
    `<h2 id="exercise">Repair a broken request</h2>
<p>Paste the example below. The first check should fail because of the comma immediately before the closing brace. Remove that comma and run the check again.</p>
<pre>{"id":"0007","tags":["trial","east"],"active":"false",}</pre>
<p>The formatted result still has two things worth inspecting. Quotation marks preserve the leading zeros in the identifier. The value of active is also a string. If an API expects a boolean, send <code>false</code> without quotes. Both versions pass a syntax check. Only the endpoint contract tells you which one makes sense.</p>
<h2 id="precision">Protect long IDs</h2>
<p>Try <code>{"ticket":9007199254740993}</code>. Converting this value to a JavaScript Number and writing it back can change the last digit. The formatter checks syntax with the browser parser, then indents the original tokens. It also leaves repeated keys visible. If two keys in the same object have the same name, resolve that ambiguity before sending the request. A receiving parser may keep only the last occurrence.</p>
<h2 id="isolate">Separate data from transport</h2>
<p>Open the <a href="examples/customer-request.json">sample customer payload</a> and compare its keys against the <a href="debug-api-request.html">API debugging exercise</a>. If the body starts with a less-than sign, inspect the response type and status before editing the JSON. You may have copied an HTML error page.</p>
<p>Use a redacted sample. The preview can contain all pasted values and the download remains on the device until you remove it. Clear the editor before sharing your screen.</p>`,
    form('json', '<label>JSON text<textarea rows="6" name="payload" maxlength="100000" spellcheck="false" placeholder=\'{"id":"0007","active":false}\' required></textarea><small>Up to 100,000 characters · 80 levels deep</small></label>', 'Check and format'))
];

export const workshops = [
  guide('repeat-photo-points', 'SurveyCam · Field work', 'Photograph the same site from the same spot',
    'Use a repeatable camera position and a photo log to distinguish a physical change from a change in framing.',
    `<p>On Monday you can see two empty fence bays. On Friday the frame shows a completed panel. Can you tell which bay it belongs to? If the gate has dropped out of the picture, a perfectly sharp photo may still leave that question unanswered.</p>
<h2 id="anchor">Write a position another person can find</h2>
<p>Choose a fixed feature at an accessible observation point, such as the hinge side of a gate. Give it a short code, G02. Stand at that mark, face east and take one wide view at 1×. Include a drain at the lower left and the upright at the far right. Record the lens setting and approximate camera height. Save one wider context photo showing the position itself.</p>
<pre>G02 · East fence · Camera at 1.4 m
Left edge   gate hinge and drain
Centre      joint between bays 1 and 2
Right edge  corner upright</pre>
<h2 id="revisit">Repeat the wide shot before the close-up</h2>
<p>Open the previous wide shot on the next visit. Match the edges before comparing the centre. If the near drain moves relative to the far post, move the camera position first. Zooming alone can make the post bigger while leaving the alignment wrong. Take a separate detail shot of the panel fasteners.</p>
<p>Use the <a href="examples/photo-log.csv" download>sample photo log (CSV)</a> to follow two visits. Filter on G02. The first two rows support one narrow observation, the left panel is now present. The third row starts a different point because a vehicle blocked the old view. Keep it out of the comparison pair.</p>
<h2 id="handoff">Prepare the reader’s copy</h2>
<p>Put the two wide images side by side with the point code and visit number under each. Caption the third image as a new angle. If a date or <a href="gps-converter.html">location stamp</a> overlaps the feature, use the original view and put the stamp information in the caption. Check the <a href="/surveycam/assets/sample-site-report.pdf">SurveyCam example PDF</a> for a report layout, then use the <a href="field-photo-report.html">report checklist</a> for the handoff.</p>`),
  guide('stock-count', 'ShopPilot · Inventory', 'Trace a stock mismatch before adjusting it',
    'Reconcile three shelf counts with a downloadable practice ledger. Find a missing unit, a matched line and a return counted twice.',
    `<p>A stock adjustment changes a balance. It can also hide a missing receipt or a return that someone entered twice. This exercise uses fictional products and one shelf. Download the <a href="examples/stock-count.csv" download>stock count CSV</a> and keep the source sheet unchanged while you work on a copy.</p>
<h2 id="cutoff">Freeze one point in time</h2>
<p>Use a count time of 18:00. Start with the quantity on that shelf at opening. Include deliveries physically moved to it by 18:00. Keep sealed deliveries in a receiving area separate. If a customer brings back a damaged pen, include it only if the count really includes damaged goods. In this worksheet, damaged stock has been removed from the saleable shelf.</p>
<h2 id="calculate">Calculate the difference in two columns</h2>
<p>Label column H Expected and column I Difference. Enter the following in row 2 and fill down through row 4. A negative difference means fewer items on the shelf than the movements predict.</p>
<pre>H2   =B2+C2-D2+E2-F2
I2   =G2-H2</pre>
<div class="table-wrap"><table><thead><tr><th>SKU</th><th>Expected</th><th>Counted</th><th>Difference</th></tr></thead><tbody><tr><td>PEN-B</td><td>26</td><td>25</td><td>−1</td></tr><tr><td>PAD-A</td><td>12</td><td>12</td><td>0</td></tr><tr><td>CLIP-S</td><td>15</td><td>17</td><td>+2</td></tr></tbody></table></div>
<h2 id="trace">Test two explanations</h2>
<p>Suppose the last pen sale was recorded at 18:02 but left the shelf at 17:58. Adding that sale to the count period brings the expected quantity to 25. Record the time discrepancy before changing a live record.</p>
<p>For CLIP-S, imagine the two returns were included in both the counted shelf and a separate returns tray total. A physical recount that excludes the duplicate tray entry gives 15. If the recount still gives 17, leave the cause open and check receipts. Combining both differences into a single net gain of one would hide both questions.</p>
<p>Use the <a href="/shoppilot-erp/user-manual.html">ShopPilot manual</a> to locate the corresponding records. The worksheet is for reconciliation and has no direct connection to your shop data.</p>`),
  guide('exit-ticket', 'EduSheet · Teaching', 'Turn a three-question exit ticket into a lesson',
    'Score a short fractions exercise by skill, handle an absence and use the pattern of errors to plan the next ten minutes.',
    `<p>A total of two out of three tells you very little about what to teach tomorrow. One child may recognise an equivalent fraction but struggle to compare two quantities. Another may guess the comparison correctly without knowing what the denominator means.</p>
<h2 id="questions">Use the same whole throughout</h2>
<ol><li>Draw a rectangle divided into four equal parts. Shade three. Ask the learner to label the shaded fraction and explain why the parts must be equal.</li><li>Draw an identical rectangle split into eight parts. Ask the learner to shade the same amount. Look for six shaded eighths.</li><li>Ask which is greater, three quarters or five eighths. Require a drawing or a short explanation. Six eighths is one eighth more than five eighths.</li></ol>
<p>Give one mark per demonstrated skill. Record an attempted but incorrect answer as zero. Leave an absent learner’s row empty. Keep any partial reasoning in a separate note so that the numeric column stays consistent.</p>
<h2 id="sample">Read the sample by column</h2>
<p>Open the <a href="examples/exit-ticket.csv" download>practice results (CSV)</a>. There are eight rows of learners and seven attempts. Put <code>=AVERAGE(B2:B9)</code> below the first skill and fill right. Format the answers as percentages.</p>
<pre>Equal parts    6/7  ≈ 86%
Equivalent     4/7  ≈ 57%
Compare        3/7  ≈ 43%</pre>
<p>The smallest percentage is comparison. Look at B and F before choosing that as your starting point. Both recognised the quarters and missed the move to eighths. C made that move and still needs help comparing. D needs an earlier check on equal parts. H has no recorded attempt.</p>
<h2 id="followup">Spend ten minutes on the gap</h2>
<p>Use two minutes for a fold into quarters, four to fold the same strip into eighths and two to compare shaded lengths. Use the final two minutes for a new pair, one half and three eighths. Ask for the drawing before showing the answer. Save both results separately so the second attempt remains visible in the <a href="weekly-teaching-plan.html">weekly teaching plan</a>. See the <a href="/EduSheet/manual.html">EduSheet manual</a> for preparing the paper.</p>`),
  guide('devdesk-linked-notes', 'DevDesk · Knowledge graph', 'Trace a release decision through linked notes',
    'Build a small graph from a problem, a test and a decision. Use the links to recover why a behaviour changed.',
    `<p>Six weeks after a release, someone asks why a video player offers Retry after a delay. A task called “Fix loading” can tell you that work finished. A linked decision note can tell you what the test showed and which behaviour to preserve next time.</p>
<h2 id="graph">Read the local view first</h2>
<figure><a href="/devdesk/assets/img/graph-reference.jpg"><img src="/devdesk/assets/img/graph-reference.jpg" alt="DevDesk local knowledge graph with Home at the centre and a surrounding ring of project notes" loading="lazy"></a><figcaption>The DevDesk reference workspace shows 24 notes in the header and 18 in the local depth-one view. Open the image for the full controls.</figcaption></figure>
<p>Start with a note you recognise. In the screenshot the centre is Home. The local view is a way to explore nearby connections. A smaller local count is a reason to check the selected view before concluding that files are missing. Switch to Workspace to look beyond the immediate neighbours.</p>
<h2 id="exercise">Make three small notes</h2>
<p>In a practice workspace, give each note a distinct title. Link from the problem to the test, then from the decision back to both. Use the <a href="/devdesk/manual/links-backlinks-nodes.html">links and backlinks manual</a> for the editor controls.</p>
<pre>Problem • Next clip leaves an empty stage
Test • Delay the second media response for 20 seconds
Decision • Show loading, then offer a manual retry</pre>
<p>Record the actual delay and the observed label in the test note. Keep the reason for choosing manual retry in the decision note. Automatic retries can obscure a slow connection and repeat requests even after the visitor has walked away.</p>
<h2 id="audit">Walk the graph backwards</h2>
<p>Open the test note without using Home. Find the decision through an incoming link and follow it back to the original problem. If you reach a similarly named test from another release, add a product name and a date to disambiguate it. A second person should be able to start with the <a href="video-buffering.html">player test</a> and recover the decision without knowing your folder structure.</p>`),
  guide('receipt-packet', 'PaperAid · Documents', 'Build a receipt packet a reviewer can check',
    'Match filenames to a one-page index, handle a missing slip and catch a duplicate before exporting the final PDF.',
    `<p>A folder with eleven receipt photos can represent ten purchases. A long receipt may need two photographs, and the same slip may have arrived through both a camera and a messaging app. Start with a line per purchase, then attach photographs to those lines.</p>
<h2 id="index">Write the index before sorting photos</h2>
<p>For a practice packet, use the following fictional purchases. Put the purchase ID on each working filename. Preserve the original files separately. The last line has no image, so the index explicitly leaves its page number open.</p>
<pre>ID   Description      Amount    PDF page
R01  Marker pack       75.00    2
R02  Printing         120.00    3–4
R03  Envelopes         30.00    pending</pre>
<p>The list adds to 225.00. Only 195.00 has a slip in the packet. Show both figures so the reader can see the reason for the difference. Counting the printing receipt twice because it spans two pages would inflate the photographed amount to 315.00.</p>
<h2 id="sequence">Make long slips easy to follow</h2>
<p>For R02, keep one identifiable line in both photographs. Name them R02-a and R02-b. Put the merchant and date in the first frame and the total in the second. Mark the repeated line as an overlap in the index. When checking duplicates, compare the merchant, date and reference as well as the total. Two purchases of the same amount can be legitimate.</p>
<h2 id="check">Review from the recipient’s side</h2>
<p>Use a clean image of the index as page one in <a href="photos-to-pdf.html">Photos to PDF</a>, then add the three photographs. Open the resulting four-page file on a phone. Follow R02 from the index to both pages, check the final digits and confirm that R03 is still labelled pending. If the missing slip arrives later, revise the index and send a clearly dated replacement packet.</p>
<p>Crop unrelated personal details from the sharing copy where appropriate. Keep the original record private. See the <a href="/paperaid/manual.html">PaperAid manual</a> for working with document images.</p>`)
];

export const engineering = [
  guide('video-buffering', 'Web development · Media', 'Why a player goes blank between clips',
    'Follow the homepage player through a slow start, a mid-clip stall and a retry. Reproduce each case with a short browser test.',
    `<p>A playlist can display its next title immediately while the first frame is still seconds away. This makes the title a poor signal for hiding the loading indicator. The <a href="/src/site/interactions/app-promos.js">homepage player code</a> handles the wait in two places.</p>
<h2 id="start">Trace the first frame</h2>
<p>Find <code>startCurrent</code> in the file. When the source changes, or the video has too little data to advance, the player calls <code>setLoading(true)</code> before the playback attempt settles. The stage becomes busy and the label reads “Loading video…”. Waiting for a later media event alone would leave the interval after Next unexplained.</p>
<p>The <code>playing</code> handler clears that state and reveals the video. After playback has started, a further wait is labelled “Buffering…”. The handler checks the ready state because a network stall can happen while enough video remains buffered for the viewer.</p>
<h2 id="reproduce">Test three transitions</h2>
<ol><li>Open the <a href="/">portfolio</a> with the player in view. In the browser network panel, disable cache for this test and throttle requests. Start one clip and press Next. Check the label while the new media request is pending.</li><li>Restore normal speed until frames advance. Slow the connection again and seek beyond the downloaded section. Compare the new message with the first one.</li><li>Keep the tab visible and the wait uninterrupted. The 15-second timer should offer Retry. Restore connectivity and retry. For a mid-clip interruption, compare the resumed position with the point of interruption.</li></ol>
<h2 id="race">Look for a late failure</h2>
<p>Press Next twice quickly under throttling. The first playback promise may reject after the second clip has started. The player increments <code>playAttempt</code> and checks the saved number in the rejection handler. An older failure should never replace the current controls. If you report a problem, include the sequence of button presses, the visible label and whether the tab stayed in the foreground. Reset the network controls afterwards.</p>`),
  guide('offline-docs', 'Web development · Caching', 'Check which pages really work offline',
    'Use the DevDesk documentation cache to test a saved manual, an uncached address and a video request independently.',
    `<p>Seeing a page after disconnecting is only half the test. A fallback can display the homepage at the address of a manual chapter. Read the heading and a sentence from the middle of the chapter before recording a pass.</p>
<h2 id="install">Inspect the installation list</h2>
<p>Open <a href="/devdesk/">DevDesk</a> in a fresh browser profile and let it finish loading online. In the browser’s Application panel, look for a service worker controlling the page. Reload once if needed. Inspect Cache Storage for a cache whose name begins with <code>devdesk-docs-</code>. Compare its entries with <code>ASSETS</code> in the <a href="/devdesk/sw.js">worker source</a>.</p>
<p>Installation uses <code>Promise.allSettled</code>. A failed image download can leave a worker installed with only some of its listed files. Check the particular HTML, CSS and screenshot entries needed for your chapter. An active worker alone tells you very little about those three files.</p>
<h2 id="test">Run two different navigations</h2>
<ol><li>Open the <a href="/devdesk/manual/getting-started.html">getting started chapter</a>. Write down its heading. Set the browser network panel to Offline and reload normally. Compare the heading, text and illustrations.</li><li>While offline, add <code>?offline-trial=123</code> to that chapter’s URL, choosing a value you have never visited. The worker matches the search string, so this variation can miss the stored response. Compare any fallback heading with the one you recorded.</li></ol>
<h2 id="media">Explain why replay is different</h2>
<p>The fetch handler lets requests containing a Range header pass through. It also skips video requests under the app promotion directory. A replay can still succeed from a browser buffer, but it is outside this documentation cache. Try seeking well beyond the loaded portion before promising offline playback. Restore the network setting and reload the original address. For slow connections, see the <a href="video-buffering.html">player test sequence</a>.</p>`),
  guide('pdf-offsets', 'File formats · PDF', 'Inspect a photo PDF one byte at a time',
    'Build a two-page sample and check the cross-reference offsets that let a reader find the page and image objects.',
    `<p>A browser can display a PDF even when the file has a damaged cross-reference table. Some readers recover by scanning for objects. A useful test checks that a reader can jump directly to the correct byte.</p>
<h2 id="map">Map the objects</h2>
<p>Use <a href="photos-to-pdf.html">Photos to PDF</a> with a tall image followed by a wide image. The <a href="tool-core.js">local writer</a> assigns object 1 to the catalogue and 2 to the pages tree. Each photo adds a page, an image and a drawing stream. The first page is object 3 and the second page is object 6. The cross-reference table should contain nine entries including the reserved entry zero.</p>
<pre>1  Catalogue → 2
2  Pages → [3, 6]
3  Portrait page → 4 image + 5 drawing
6  Landscape page → 7 image + 8 drawing</pre>
<h2 id="verify">Read the final pointer</h2>
<p>Save the following as check.mjs beside the downloaded photos.pdf and run <code>node check.mjs</code>. This small diagnostic assumes the plain table used by this tool. Other PDF writers can use compressed cross-reference streams.</p>
<pre>import { readFileSync } from 'node:fs'
const bytes = readFileSync('photos.pdf')
const text = bytes.toString('latin1')
const tail = text.match(/startxref\\s+(\\d+)\\s+%%EOF\\s*$/)
if (!tail) throw Error('Missing trailer')
const rows = text.slice(Number(tail[1])).split('\\n')
if (rows[0] !== 'xref') throw Error('Wrong offset')
console.log(rows[1])
const page = Number(rows[8].slice(0, 10))
console.log(text.slice(page, page + 7))</pre>
<p>Expect <code>0 9</code> followed by <code>6 0 obj</code>. The first two lines in the table are the heading and the range. Object zero starts on row index 2, so object six starts on row index 8.</p>
<h2 id="failure">Explain an offset that drifts</h2>
<p>The header contains non-ASCII characters and the photo streams contain arbitrary bytes. Counting string characters before UTF-8 encoding shifts every later address. This writer counts encoded bytes and Blob sizes as it appends each part. The diagnostic uses a one-byte string mapping so its indexes line up with file offsets. Finally inspect both page orientations visually. A correct pointer can still lead to an upside-down photo.</p>`),
  guide('timestamp-units', 'Data formats · Time', 'Spot a seconds versus milliseconds bug',
    'Use one fixed API fixture to distinguish a timestamp unit error from a display time zone difference.',
    `<p>The sample customer was created on 1 January 2024 in UTC. A list view shows a date in January 1970. A detail view shows the previous evening in December 2023. The two screens need different investigations.</p>
<h2 id="fixture">Begin with one known instant</h2>
<p>Open the <a href="examples/customer-request.json">customer fixture</a> and find <code>createdAtSeconds</code>. The field name specifies seconds. JavaScript’s numeric Date constructor expects milliseconds. Compare both inputs using an ISO string so the machine’s display zone does not affect the result.</p>
<pre>const seconds = 1704067200
new Date(seconds).toISOString()
// 1970-01-20T17:21:07.200Z
new Date(seconds * 1000).toISOString()
// 2024-01-01T00:00:00.000Z</pre>
<p>Convert once at the boundary where you read the response. If you store the result in a view model, name it createdAtMs. Search for any second multiplication in the renderer. Avoid guessing units by counting digits. A short number can describe a real historical value.</p>
<h2 id="zone">Compare local displays</h2>
<p>Take the second result and subtract five hours for a display at UTC−05:00. The calendar reads 31 December 2023 at 19:00. Add five and a half hours for UTC+05:30 and it reads 1 January 2024 at 05:30. Both represent the same instant. Decide which zone defines the report’s day before grouping rows by date.</p>
<h2 id="tests">Add three regression cases</h2>
<ul><li>Use zero seconds to test the epoch. A truthiness check can silently treat zero as missing.</li><li>Use the fixture above to check the conversion and a day boundary together.</li><li>Pass a missing field and verify the view shows an explicit unknown date. Converting null directly to a number can manufacture a date in 1970.</li></ul>
<p>Run a redacted response through the <a href="json-checker.html">JSON checker</a> to see whether the field is a number, a quoted value or absent. Document the expected type alongside the units.</p>`),
  guide('playlist-order', 'Web development · Playlists', 'Test a shuffled playlist for repeated apps',
    'Work through two short queues by hand and find a case where a forward swap leaves two clips from the same app together.',
    `<p>Imagine a playlist with two SurveyCam clips, two DevDesk clips and one EduSheet clip. Each file is different, but two clips from one app can feel like a repeat. The <a href="/src/site/interactions/app-promos.js">portfolio player</a> first shuffles the items, then tries to separate matching neighbours.</p>
<h2 id="trace">Trace a successful swap</h2>
<p>Write the app initial on five cards. Use the number to distinguish clips. Start with the order below and scan from left to right. When the second S appears, look ahead for a different initial and exchange the two cards.</p>
<pre>Start     S1  S2  D1  D2  E1
Swap      S1  D1  S2  D2  E1</pre>
<p>All five identifiers still appear exactly once. Checking only the initials could miss a bug where D1 is accidentally copied over D2. Test item identity and app separation independently.</p>
<h2 id="edge">Find the boundary of the approach</h2>
<p>Try D1, E1, D2, S1, S2. The only repeat occurs at the very end. There is no later card to swap with S2. Yet moving S1 between E1 and D2 would yield D1, E1, S1, D2, S2. A forward-only repair is a preference for variety. It cannot guarantee the best possible order.</p>
<p>Some inputs make perfect separation impossible. With four S cards and one D card, the D creates just two spaces for runs of S. Even the best arrangement contains at least two adjacent same-app pairs. A single-app language filter is the extreme case.</p>
<h2 id="measure">Record a reproducible test</h2>
<p>For each trial, save the filtered input IDs, the order after the initial shuffle and the final order. Count equal neighbouring app names, check that the ID lists match after sorting copies, then test the last-to-first transition if the queue loops. A single random screenshot rarely identifies which stage introduced a duplicate. Use the <a href="video-buffering.html">transition test</a> separately to check that the chosen clip actually starts.</p>`)
];
