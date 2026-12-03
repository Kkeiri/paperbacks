const Table = ({ head, rows }) => (
  <div className="table-wrap">
    <table className="data-table">
      {head && <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>}
      <tbody>
        {rows.map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}
      </tbody>
    </table>
  </div>
);

export default function About() {
  return (
    <>
      <section>
        <h2 className="section-title">Our Story</h2>
        <p>
          Paperbacks started in 2025 as a small online shelf for friends who loved swapping book
          recommendations. Today, we bring books to readers across the Philippines, especially those
          far from a physical bookstore, and we proudly highlight Filipino authors and their stories.
        </p>
      </section>

      <section>
        <h2 className="section-title">Company Information</h2>
        <Table
          head={['Detail', 'Information']}
          rows={[
            ['Store Name', 'Paperbacks'],
            ['Founded', '2025'],
            ['Owner', 'Jaimee Kelly Torcelino'],
            ['Location', 'Caloocan City, Metro Manila, Philippines'],
            ['Email', 'folklore@folktalesbookshop.com'],
            ['Contact Number', '0917 123 4567'],
            ['Business Hours', 'Monday - Saturday, 9:00 AM - 7:00 PM'],
          ]}
        />
      </section>

      <section>
        <h2 className="section-title">Why Shop With Us</h2>
        <Table
          rows={[
            ['Honest Reviews', 'Real ratings and comments from fellow readers.'],
            ['Nationwide Delivery', '2-5 business days through trusted courier partners.'],
            ['Filipino Books', 'A dedicated category for local authors and stories.'],
            ['Community', 'Discover, review and recommend books with other readers.'],
          ]}
        />
      </section>

      <section>
        <h2 className="section-title">Frequently Asked Questions</h2>
        <Table
          head={['Question', 'Answer']}
          rows={[
            ['Do you ship outside Metro Manila?', 'Yes, we ship nationwide.'],
            ['Can I return a damaged book?', 'Yes, within 7 days of delivery with proof of damage.'],
            ['Do you sell e-books?', 'Not yet - we currently offer physical copies only.'],
            ['How do I track my order?', 'Open My Orders and check the delivery status on your receipt.'],
          ]}
        />
      </section>
    </>
  );
}