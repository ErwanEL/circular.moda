import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Dialog,
  Field,
  Input,
  Select,
  Switch,
  Tabs,
} from '@personal-hub/ui';
import { FiLayers } from 'react-icons/fi';
import manifest from '../../package.json';

const version = manifest.dependencies['@personal-hub/ui']
  .split('ui-')
  .pop()
  ?.replace('.tgz', '');
const colors = [
  ['Page', 'page'],
  ['Surface', 'surface'],
  ['Bordure', 'border'],
  ['Texte', 'text-primary'],
  ['Secondaire', 'text-secondary'],
  ['Action', 'ui-primary'],
  ['Succès', 'ui-success'],
  ['Attention', 'ui-warning'],
  ['Erreur', 'ui-danger'],
  ['Information', 'ui-info'],
];

export default function DesignSystem() {
  const [tab, setTab] = useState('palette');
  const [name, setName] = useState('Veste en jean');
  const [category, setCategory] = useState('Vestes');
  const [featured, setFeatured] = useState(false);
  const [preview, setPreview] = useState(false);
  return (
    <Card className="note gallery">
      <h2>
        <FiLayers /> Design system du HUB
      </h2>
      <p>Bibliothèque locale @personal-hub/ui · {version}</p>
      <Tabs
        label="Composants du HUB"
        variant="line"
        value={tab}
        onValueChange={setTab}
        items={[
          { value: 'palette', label: 'Couleurs' },
          { value: 'form', label: 'Formulaire' },
          { value: 'states', label: 'États' },
        ]}
      >
        {tab === 'palette' && (
          <div className="swatches">
            {colors.map(([label, token]) => (
              <div key={token}>
                <div style={{ background: 'var(--' + token + ')' }} />
                {label}
                <small>--{token}</small>
              </div>
            ))}
          </div>
        )}
        {tab === 'form' && (
          <div className="demo">
            <Field label="Nom de l’article" required>
              {(props) => (
                <Input
                  {...props}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              )}
            </Field>
            <Field label="Catégorie">
              {(props) => (
                <Select
                  {...props}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option>Vestes</option>
                  <option>Robes</option>
                  <option>Accessoires</option>
                </Select>
              )}
            </Field>
            <Switch
              label="Mettre en avant"
              description="Exemple local sans enregistrement dans le catalogue."
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
            />
            <div className="samples">
              <Button disabled={!name.trim()} onClick={() => setPreview(true)}>
                Aperçu
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setName('Veste en jean');
                  setCategory('Vestes');
                  setFeatured(false);
                }}
              >
                Réinitialiser
              </Button>
            </div>
            <Dialog
              title="Aperçu de la fiche"
              open={preview}
              onOpenChange={setPreview}
            >
              <h3>{name}</h3>
              <p>{category}</p>
              {featured && <Badge tone="success">À la une</Badge>}
            </Dialog>
          </div>
        )}
        {tab === 'states' && (
          <>
            <div className="samples">
              <Badge>Brouillon</Badge>
              <Badge tone="success">Publié</Badge>
              <Badge tone="warning">En attente</Badge>
              <Badge tone="info">En révision</Badge>
              <Badge tone="danger">Erreur</Badge>
            </div>
            <div className="samples">
              <Button loading>Chargement</Button>
              <Button disabled>Indisponible</Button>
            </div>
          </>
        )}
      </Tabs>
    </Card>
  );
}
