import { useEffect, useState } from 'react';
import { api, peso } from '../../api';
import Crud from '../../components/Crud';
import { Cover } from '../../components/ui';

export function Books() {
  const [authors, setAuthors] = useState([]);
  const [cats, setCats] = useState([]);

  const loadLists = () => {
    api('/authors').then(setAuthors);
    api('/categories').then(setCats);
  };

  useEffect(() => {
    loadLists();
  }, []);

  const fields = [
    { key: 'title', label: 'Title', required: true },
    {
      key: 'author_name',
      label: 'Author (pick one or type a new name)',
      type: 'combo',
      required: true,
      placeholder: 'Start typing an author name...',
      options: authors.map((a) => ({ value: a.id, label: a.name })),
    },
    { key: 'author_filipino', label: 'New author is Filipino', type: 'checkbox' },
    { key: 'category_id', label: 'Category', type: 'select', required: true, options: cats.map((c) => ({ value: c.id, label: c.name })) },
    { key: 'price', label: 'Price (PHP)', type: 'number', required: true },
    { key: 'stock', label: 'Stock', type: 'number', required: true },
    { key: 'cover_url', label: 'Cover image path (example: /images/my-book.png)' },
    { key: 'description', label: 'Description', type: 'textarea' },
  ];

  const columns = [
    { label: 'Cover', render: (b) => <Cover book={b} /> },
    { label: 'Title', render: (b) => b.title },
    { label: 'Author', render: (b) => b.author_name },
    { label: 'Category', render: (b) => b.category_name || '-' },
    { label: 'Price', render: (b) => peso(b.price) },
    { label: 'Stock', render: (b) => b.stock },
  ];

  const toPayload = (f) => {
    const cat = cats.find((c) => String(c.id) === String(f.category_id));
    return { ...f, is_filipino: cat?.name === 'Filipino' };
  };

  return (
    <Crud
      title="Book"
      endpoint="/books"
      fields={fields}
      columns={columns}
      toPayload={toPayload}
      onSaved={loadLists}
    />
  );
}

export function Categories() {
  return (
    <Crud
      title="Category"
      endpoint="/categories"
      fields={[{ key: 'name', label: 'Category Name', required: true }]}
      columns={[{ label: 'Name', render: (c) => c.name }]}
    />
  );
}

export function Authors() {
  return (
    <Crud
      title="Author"
      endpoint="/authors"
      fields={[
        { key: 'name', label: 'Author Name', required: true },
        { key: 'photo_url', label: 'Photo path (optional)' },
        { key: 'is_filipino', label: 'Filipino author', type: 'checkbox' },
        { key: 'bio', label: 'Short Bio', type: 'textarea' },
      ]}
      columns={[
        { label: 'Name', render: (a) => a.name },
        { label: 'Filipino', render: (a) => (a.is_filipino ? 'Yes' : 'No') },
        { label: 'Bio', render: (a) => a.bio },
      ]}
    />
  );
}